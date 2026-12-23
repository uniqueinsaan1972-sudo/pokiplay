-- ============================================================================
-- POKIPLAY migration 2  —  run in Supabase > SQL Editor (safe to re-run).
-- ALWAYS run migration-3.sql again after this one (3 adds the newest versions of some functions).
-- Gives you: real usernames (no "_abc" suffix), sequential player UIDs (admin = 1),
-- show/hide profile picture, profile pictures for other players, real leaderboard
-- (daily / weekly / monthly / all-time), friend requests by UID or username,
-- and "restore my points on a new phone".
-- ============================================================================

-- 1) New profile columns ------------------------------------------------------
alter table profiles add column if not exists uid_num bigint;
alter table profiles add column if not exists show_avatar boolean not null default true;
alter table profiles add column if not exists avatar_url text;
alter table profiles add column if not exists progress jsonb not null default '{}'::jsonb;
create sequence if not exists player_uid_seq start 2;
create unique index if not exists profiles_uid_num_key on profiles (uid_num);

-- 2) Username = exactly what the player typed (a number is added only if it is taken)
create or replace function public.pick_username(p_wanted text, p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare base text; cand text; n int := 0;
begin
  base := regexp_replace(coalesce(nullif(p_wanted,''), split_part(p_email,'@',1), 'player'), '[^A-Za-z0-9_]', '', 'g');
  if char_length(base) < 3 then base := 'player' || base; end if;
  base := left(base, 16); cand := base;
  while exists (select 1 from profiles where lower(username) = lower(cand)) loop
    n := n + 1; cand := left(base, 16 - char_length(n::text)) || n::text;
  end loop;
  return cand;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, uid_num)
  values (new.id, public.pick_username(new.raw_user_meta_data->>'username', new.email), nextval('player_uid_seq'))
  on conflict (id) do nothing;
  return new;
exception when unique_violation then
  insert into public.profiles (id, username, uid_num)
  values (new.id, 'player_' || left(replace(new.id::text,'-',''), 8), nextval('player_uid_seq'))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.username_available(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from profiles where lower(username) = lower(trim(p_name)));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- 3) UIDs for everyone who already exists: admin = 1, the rest in sign-up order
do $$
declare r record;
begin
  update profiles set uid_num = 1
   where id = (select id from profiles where role = 'admin' order by created_at asc limit 1)
     and not exists (select 1 from profiles where uid_num = 1);
  for r in select id from profiles where uid_num is null order by created_at asc, id loop
    update profiles set uid_num = nextval('player_uid_seq') where id = r.id;
  end loop;
end $$;

-- 4) Repair old usernames that got the ugly "_abc" suffix (only when the real name is free)
do $$
declare r record; want text;
begin
  for r in select p.id, u.raw_user_meta_data->>'username' as m from profiles p join auth.users u on u.id = p.id loop
    want := nullif(r.m, '');
    continue when want is null or want !~ '^[A-Za-z0-9_]{3,16}$';
    if not exists (select 1 from profiles where lower(username) = lower(want) and id <> r.id) then
      update profiles set username = want where id = r.id and username <> want;
    end if;
  end loop;
end $$;

-- 5) Players can edit their own name/picture, but never role / ban / uid / identity columns
drop policy if exists "own profile" on profiles;
drop policy if exists "own profile update" on profiles;
create policy "own profile update" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create or replace function public.protect_profile_cols() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role; new.banned := old.banned; new.ban_reason := old.ban_reason; new.ban_until := old.ban_until;
    new.uid_num := old.uid_num; new.identity_status := old.identity_status; new.identity_doc_type := old.identity_doc_type;
    new.identity_legal_name := old.identity_legal_name; new.identity_doc_last4 := old.identity_doc_last4; new.identity_note := old.identity_note;
  end if;
  return new;
end $$;
drop trigger if exists protect_profile_cols_t on profiles;
create trigger protect_profile_cols_t before update on profiles for each row execute function public.protect_profile_cols();

-- 6) Profile pictures (public bucket; each player can only write inside their own folder)
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
drop policy if exists "avatars public read" on storage.objects;
drop policy if exists "avatars own insert" on storage.objects;
drop policy if exists "avatars own update" on storage.objects;
drop policy if exists "avatars own delete" on storage.objects;
create policy "avatars public read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars own insert" on storage.objects for insert with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars own update" on storage.objects for update using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars own delete" on storage.objects for delete using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- 7) Results: a player can only ADD their own rows (points can never go down)
drop policy if exists "own results" on results;
drop policy if exists "own results insert" on results;
drop policy if exists "own results select" on results;
create policy "own results insert" on results for insert with check (auth.uid() = user_id and score between 0 and 10000);
create policy "own results select" on results for select using (auth.uid() = user_id);

-- 8) Leaderboard. A new account has 0 points and is NOT listed until it earns points.
drop function if exists public.leaderboard_top(text, text, int);
create function public.leaderboard_top(p_period text default 'weekly', p_tz text default 'UTC', p_limit int default 100)
returns table (user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, points bigint, games bigint)
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz; zone text := coalesce(nullif(p_tz, ''), 'UTC');
begin
  begin perform now() at time zone zone; exception when others then zone := 'UTC'; end;
  since := case p_period
    when 'daily'   then date_trunc('day',   now() at time zone zone) at time zone zone
    when 'weekly'  then date_trunc('week',  now() at time zone zone) at time zone zone
    when 'monthly' then date_trunc('month', now() at time zone zone) at time zone zone
    else '-infinity'::timestamptz end;
  return query
    select p.id, p.uid_num, p.username,
           case when p.show_avatar then p.avatar_emoji end, case when p.show_avatar then p.avatar_color end, case when p.show_avatar then p.avatar_url end,
           sum(r.score)::bigint, (count(*) filter (where r.game_id <> 'badge-bonus'))::bigint
    from results r join profiles p on p.id = r.user_id
    where r.played_at >= since
      and not exists (select 1 from bans b where b.user_id = r.user_id and b.lifted_at is null and (b.until is null or b.until > now()))
    group by p.id
    having sum(r.score) > 0
    order by 7 desc, 3 asc
    limit least(greatest(p_limit, 1), 200);
end $$;
grant execute on function public.leaderboard_top(text, text, int) to anon, authenticated;

-- 9) "My totals" so points / games / wins survive a new phone or cleared browser
drop function if exists public.my_stats();
create or replace function public.my_stats() returns table (points bigint, games bigint, wins bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(sum(score), 0)::bigint,
         (count(*) filter (where game_id <> 'badge-bonus'))::bigint,
         (count(*) filter (where game_id <> 'badge-bonus' and rank = 1 and (score > 0 or players = 1)))::bigint
  from results where user_id = auth.uid();
$$;
grant execute on function public.my_stats() to authenticated;

-- 10) Find players by UID or username, and friend requests
drop function if exists public.find_player(text);
create or replace function public.find_player(p_query text) returns table (user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, relation text)
language sql stable security definer set search_path = public as $$
  select p.id, p.uid_num, p.username,
         case when p.show_avatar then p.avatar_emoji end, case when p.show_avatar then p.avatar_color end, case when p.show_avatar then p.avatar_url end,
         coalesce((select case f.status when 'accepted' then 'friend' else case when f.user_id = auth.uid() then 'outgoing' else 'incoming' end end
                   from friendships f where (f.user_id = auth.uid() and f.friend_id = p.id) or (f.friend_id = auth.uid() and f.user_id = p.id) limit 1), 'none')
  from profiles p
  where p.id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
    and char_length(trim(p_query)) >= 1
    and ( lower(p.username) = lower(trim(p_query))
       or (trim(p_query) ~ '^[0-9]{1,9}$' and p.uid_num = trim(p_query)::bigint)
       or lower(p.username) like lower(replace(replace(trim(p_query), '%', ''), '_', '\_')) || '%' )
  order by p.uid_num limit 20;
$$;
grant execute on function public.find_player(text) to authenticated;

drop policy if exists "own friendships" on friendships;
drop policy if exists "own friendships read" on friendships;
create policy "own friendships read" on friendships for select using (auth.uid() in (user_id, friend_id));

create or replace function public.friend_request(p_target uuid) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return 'login'; end if;
  if p_target = me then return 'self'; end if;
  if not exists (select 1 from profiles where id = p_target) then return 'missing'; end if;
  if exists (select 1 from friendships where user_id = p_target and friend_id = me and status = 'pending') then
    update friendships set status = 'accepted' where user_id = p_target and friend_id = me; return 'accepted';
  end if;
  if exists (select 1 from friendships where (user_id = me and friend_id = p_target) or (user_id = p_target and friend_id = me)) then return 'exists'; end if;
  insert into friendships (user_id, friend_id, status) values (me, p_target, 'pending');
  return 'sent';
end $$;
create or replace function public.friend_respond(p_from uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_accept then update friendships set status = 'accepted' where user_id = p_from and friend_id = auth.uid() and status = 'pending';
  else delete from friendships where user_id = p_from and friend_id = auth.uid() and status = 'pending'; end if;
end $$;
create or replace function public.friend_remove(p_other uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from friendships where (user_id = auth.uid() and friend_id = p_other) or (user_id = p_other and friend_id = auth.uid());
end $$;
drop function if exists public.my_friends();
create or replace function public.my_friends() returns table (user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, status text)
language sql stable security definer set search_path = public as $$
  select p.id, p.uid_num, p.username, p.avatar_emoji, p.avatar_color, p.avatar_url,
         case f.status when 'accepted' then 'friend' else case when f.user_id = auth.uid() then 'outgoing' else 'incoming' end end
  from friendships f join profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  where auth.uid() in (f.user_id, f.friend_id);
$$;
grant execute on function public.friend_request(uuid), public.friend_respond(uuid, boolean), public.friend_remove(uuid), public.my_friends() to authenticated;

-- 11) ONLINE ROOMS: lets a room made on one phone be found and joined from another device.
create table if not exists live_rooms (
  code text primary key check (char_length(code) = 6),
  data jsonb not null,
  is_public boolean not null default false,
  status text not null default 'lobby',
  updated_at timestamptz not null default now()
);
alter table live_rooms enable row level security;
drop policy if exists "live rooms read" on live_rooms;
drop policy if exists "live rooms insert" on live_rooms;
drop policy if exists "live rooms update" on live_rooms;
create policy "live rooms read" on live_rooms for select using (true);
create policy "live rooms insert" on live_rooms for insert with check (pg_column_size(data) < 30000);
create policy "live rooms update" on live_rooms for update using (true) with check (pg_column_size(data) < 30000);
grant select, insert, update on live_rooms to anon, authenticated;
create index if not exists live_rooms_public_idx on live_rooms (is_public, status, updated_at desc);
-- throw away rooms older than a day whenever a new one is created
create or replace function public.purge_live_rooms() returns trigger language plpgsql security definer set search_path = public as $$
begin delete from live_rooms where updated_at < now() - interval '1 day'; return null; end $$;
drop trigger if exists purge_live_rooms_t on live_rooms;
create trigger purge_live_rooms_t after insert on live_rooms for each statement execute function public.purge_live_rooms();
