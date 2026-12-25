-- POKIPLAY migration 4: Block / Unfriend safety tools + "Delete chat" (for me only)
-- Run ONCE in Supabase → SQL Editor, after migration-3.sql. Safe to run again.

-- 1) Blocks (private: you can only see who YOU blocked)
create table if not exists blocks (
  blocker uuid not null references profiles(id) on delete cascade,
  blocked uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
alter table blocks enable row level security;
drop policy if exists "own blocks" on blocks;
create policy "own blocks" on blocks for select using (auth.uid() = blocker);
grant select on blocks to authenticated;

-- 2) "Delete chat" hides old messages for ME only (the other person keeps theirs)
create table if not exists chat_clears (
  user_id uuid not null references profiles(id) on delete cascade,
  other_id uuid not null references profiles(id) on delete cascade,
  cleared_at timestamptz not null default now(),
  primary key (user_id, other_id)
);
alter table chat_clears enable row level security;
drop policy if exists "own clears" on chat_clears;
create policy "own clears" on chat_clears for select using (auth.uid() = user_id);
grant select on chat_clears to authenticated;

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;

create or replace function public.block_user(p_other uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_other is null or p_other = auth.uid() then return; end if;
  insert into blocks (blocker, blocked) values (auth.uid(), p_other) on conflict do nothing;
  delete from friendships where (user_id = auth.uid() and friend_id = p_other) or (user_id = p_other and friend_id = auth.uid());
end $$;

create or replace function public.unblock_user(p_other uuid) returns void
language sql security definer set search_path = public as $$
  delete from blocks where blocker = auth.uid() and blocked = p_other;
$$;

create or replace function public.my_blocks() returns table (user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.id, p.uid_num, p.username, p.avatar_emoji, p.avatar_color, p.avatar_url
  from blocks b join profiles p on p.id = b.blocked where b.blocker = auth.uid() order by b.created_at desc;
$$;

create or replace function public.clear_chat(p_other uuid) returns void
language sql security definer set search_path = public as $$
  insert into chat_clears (user_id, other_id, cleared_at) values (auth.uid(), p_other, now())
  on conflict (user_id, other_id) do update set cleared_at = now();
$$;

-- 3) Blocked people can't send friend requests or messages (updated versions of the old functions)
create or replace function public.friend_request(p_target uuid) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return 'login'; end if;
  if p_target = me then return 'self'; end if;
  if not exists (select 1 from profiles where id = p_target) then return 'missing'; end if;
  if public.is_blocked(me, p_target) then return 'blocked'; end if;
  if exists (select 1 from friendships where user_id = p_target and friend_id = me and status = 'pending') then
    update friendships set status = 'accepted' where user_id = p_target and friend_id = me; return 'accepted';
  end if;
  if exists (select 1 from friendships where (user_id = me and friend_id = p_target) or (user_id = p_target and friend_id = me)) then return 'exists'; end if;
  insert into friendships (user_id, friend_id, status) values (me, p_target, 'pending');
  return 'sent';
end $$;

create or replace function public.send_message(p_to uuid, p_body text) returns bigint
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); b text := trim(coalesce(p_body, '')); new_id bigint;
begin
  if me is null then raise exception 'login'; end if;
  if char_length(b) = 0 or char_length(b) > 1000 then raise exception 'bad message'; end if;
  if public.is_blocked(me, p_to) then raise exception 'blocked'; end if;
  if not public.are_friends(me, p_to) then raise exception 'not friends'; end if;
  if exists (select 1 from bans where user_id = me and lifted_at is null and (until is null or until > now())) then raise exception 'banned'; end if;
  if (select count(*) from messages where from_id = me and created_at > now() - interval '10 seconds') >= 10 then raise exception 'slow down'; end if;
  insert into messages (from_id, to_id, body) values (me, p_to, b) returning id into new_id;
  return new_id;
end $$;

-- 4) Chat reads respect "Delete chat"
create or replace function public.chat_thread(p_other uuid, p_after bigint default 0) returns setof messages
language sql stable security definer set search_path = public as $$
  select * from (select * from messages
    where id > p_after and ((from_id = auth.uid() and to_id = p_other) or (from_id = p_other and to_id = auth.uid()))
      and created_at > coalesce((select cleared_at from chat_clears where user_id = auth.uid() and other_id = p_other), '-infinity'::timestamptz)
    order by id desc limit 300) t order by id asc;
$$;

create or replace function public.chat_list() returns table (
  other_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, verified boolean, last_seen timestamptz,
  last_body text, last_at timestamptz, last_from_me boolean, unread bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.uid_num, p.username, p.avatar_emoji, p.avatar_color, p.avatar_url, p.verified, p.last_seen,
         m.body, m.created_at, (m.from_id = auth.uid()),
         (select count(*) from messages x where x.from_id = p.id and x.to_id = auth.uid() and x.read_at is null
            and x.created_at > coalesce(cl.cleared_at, '-infinity'::timestamptz))
  from friendships f
  join profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  left join chat_clears cl on cl.user_id = auth.uid() and cl.other_id = p.id
  left join lateral (select body, created_at, from_id from messages
                     where ((from_id = auth.uid() and to_id = p.id) or (from_id = p.id and to_id = auth.uid()))
                       and created_at > coalesce(cl.cleared_at, '-infinity'::timestamptz) order by id desc limit 1) m on true
  where f.status = 'accepted' and auth.uid() in (f.user_id, f.friend_id)
  order by m.created_at desc nulls last, p.username;
$$;

create or replace function public.chat_unread_total() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from messages x
  left join chat_clears cl on cl.user_id = auth.uid() and cl.other_id = x.from_id
  where x.to_id = auth.uid() and x.read_at is null and x.created_at > coalesce(cl.cleared_at, '-infinity'::timestamptz);
$$;

grant execute on function public.is_blocked(uuid, uuid), public.block_user(uuid), public.unblock_user(uuid), public.my_blocks(), public.clear_chat(uuid),
  public.friend_request(uuid), public.send_message(uuid, text), public.chat_thread(uuid, bigint), public.chat_list(), public.chat_unread_total() to authenticated;
