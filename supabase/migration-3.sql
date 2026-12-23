-- ============================================================================
-- POKIPLAY migration 3 — run ONCE in Supabase > SQL Editor, AFTER migration-2.sql (safe to re-run).
-- Adds: admin tools (real users list, blue tick, hide from leaderboard, gift frames, notices,
-- give points), friend chat (Telegram style), "last seen".
-- ============================================================================

-- 1) New profile columns -----------------------------------------------------
alter table profiles add column if not exists verified boolean not null default false;        -- blue tick
alter table profiles add column if not exists hide_from_board boolean not null default false;
alter table profiles add column if not exists gift_frames text[] not null default '{}';
alter table profiles add column if not exists last_seen timestamptz;

-- players can never change these on their own account
create or replace function public.protect_profile_cols() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role; new.banned := old.banned; new.ban_reason := old.ban_reason; new.ban_until := old.ban_until;
    new.uid_num := old.uid_num; new.identity_status := old.identity_status; new.identity_doc_type := old.identity_doc_type;
    new.identity_legal_name := old.identity_legal_name; new.identity_doc_last4 := old.identity_doc_last4; new.identity_note := old.identity_note;
    new.verified := old.verified; new.hide_from_board := old.hide_from_board; new.gift_frames := old.gift_frames;
  end if;
  return new;
end $$;

-- 2) Messages from the admin ("notices") --------------------------------------
create table if not exists notices (
  id bigserial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null, body text not null default '',
  created_at timestamptz not null default now(), read_at timestamptz
);
create index if not exists notices_user_idx on notices (user_id, read_at);
alter table notices enable row level security;
drop policy if exists "own notices read" on notices;
create policy "own notices read" on notices for select using (auth.uid() = user_id);
-- the player's app collects unread notices (and marks them read in the same call)
create or replace function public.take_notices() returns setof notices
language plpgsql security definer set search_path = public as $$
begin
  return query with u as (update notices set read_at = now() where user_id = auth.uid() and read_at is null returning *) select * from u order by id;
end $$;
grant execute on function public.take_notices() to authenticated;

-- 3) Admin tools (every function checks is_admin) ------------------------------
create or replace function public.admin_users(p_tz text default 'UTC') returns table (
  user_id uuid, uid_num bigint, username text, email text, created_at timestamptz, last_seen timestamptz, role text,
  verified boolean, hide_from_board boolean, gift_frames text[], avatar_emoji text, avatar_color text, avatar_url text,
  points bigint, games bigint, wins bigint, week_points bigint, active_days int, days jsonb)
language plpgsql stable security definer set search_path = public as $$
declare zone text := coalesce(nullif(p_tz, ''), 'UTC');
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  begin perform now() at time zone zone; exception when others then zone := 'UTC'; end;
  return query
  select p.id, p.uid_num, p.username, u.email::text, p.created_at, coalesce(p.last_seen, u.last_sign_in_at), p.role::text,
         p.verified, p.hide_from_board, p.gift_frames, p.avatar_emoji, p.avatar_color, p.avatar_url,
         coalesce(s.points, 0)::bigint, coalesce(s.games, 0)::bigint, coalesce(s.wins, 0)::bigint, coalesce(s.week_points, 0)::bigint,
         (select count(*)::int from jsonb_array_elements_text(d.days) x where x::bigint > 0), d.days
  from profiles p
  join auth.users u on u.id = p.id
  left join lateral (
    select sum(r.score) as points,
           count(*) filter (where r.game_id not in ('badge-bonus','admin-adjust')) as games,
           count(*) filter (where r.game_id not in ('badge-bonus','admin-adjust') and r.rank = 1 and (r.score > 0 or r.players = 1)) as wins,
           coalesce(sum(r.score) filter (where r.played_at >= now() - interval '7 days'), 0) as week_points
    from results r where r.user_id = p.id) s on true
  left join lateral (
    select jsonb_agg(coalesce(x.pts, 0) order by g.d) as days
    from generate_series((now() at time zone zone)::date - 6, (now() at time zone zone)::date, interval '1 day') as g(d)
    left join (select (r.played_at at time zone zone)::date as d, sum(r.score) as pts from results r
               where r.user_id = p.id and r.played_at >= now() - interval '9 days' group by 1) x on x.d = g.d::date) d on true
  order by p.uid_num nulls last;
end $$;

create or replace function public.admin_board(p_period text default 'all', p_tz text default 'UTC', p_limit int default 100) returns table (
  user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, verified boolean, hidden boolean, points bigint, games bigint)
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz; zone text := coalesce(nullif(p_tz, ''), 'UTC');
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  begin perform now() at time zone zone; exception when others then zone := 'UTC'; end;
  since := case p_period
    when 'daily'   then date_trunc('day',   now() at time zone zone) at time zone zone
    when 'weekly'  then date_trunc('week',  now() at time zone zone) at time zone zone
    when 'monthly' then date_trunc('month', now() at time zone zone) at time zone zone
    else '-infinity'::timestamptz end;
  return query
    select p.id, p.uid_num, p.username, p.avatar_emoji, p.avatar_color, p.avatar_url, p.verified, p.hide_from_board,
           sum(r.score)::bigint, (count(*) filter (where r.game_id not in ('badge-bonus','admin-adjust')))::bigint
    from results r join profiles p on p.id = r.user_id
    where r.played_at >= since
    group by p.id having sum(r.score) > 0
    order by 9 desc, 3 asc limit least(greatest(p_limit, 1), 300);
end $$;

create or replace function public.admin_set_verified(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin if not public.is_admin() then raise exception 'admin only'; end if; update profiles set verified = p_on where id = p_user; end $$;
create or replace function public.admin_set_hidden(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin if not public.is_admin() then raise exception 'admin only'; end if; update profiles set hide_from_board = p_on where id = p_user; end $$;
create or replace function public.admin_gift_frame(p_user uuid, p_frame text, p_give boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update profiles set gift_frames = case when p_give then (select array(select distinct unnest(gift_frames || p_frame))) else array_remove(gift_frames, p_frame) end where id = p_user;
end $$;
create or replace function public.admin_adjust_points(p_user uuid, p_points int, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_points <= 0 or p_points > 1000000 then raise exception 'points must be between 1 and 1000000'; end if;
  insert into results (user_id, game_id, score, rank, players) values (p_user, 'admin-adjust', p_points, 0, 1);
end $$;
-- p_user = null sends the message to every player
create or replace function public.admin_send_notice(p_user uuid, p_title text, p_body text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_user is null then insert into notices (user_id, title, body) select id, left(p_title, 80), left(p_body, 500) from profiles;
  else insert into notices (user_id, title, body) values (p_user, left(p_title, 80), left(p_body, 500)); end if;
  get diagnostics n = row_count; return n;
end $$;
grant execute on function public.admin_users(text), public.admin_board(text, text, int), public.admin_set_verified(uuid, boolean), public.admin_set_hidden(uuid, boolean),
  public.admin_gift_frame(uuid, text, boolean), public.admin_adjust_points(uuid, int, text), public.admin_send_notice(uuid, text, text) to authenticated;

-- 4) Leaderboard / friends now also carry the blue tick; hidden players are left out ---------
drop function if exists public.leaderboard_top(text, text, int);
create function public.leaderboard_top(p_period text default 'weekly', p_tz text default 'UTC', p_limit int default 100)
returns table (user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, points bigint, games bigint, verified boolean)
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
           sum(r.score)::bigint, (count(*) filter (where r.game_id not in ('badge-bonus','admin-adjust')))::bigint, p.verified
    from results r join profiles p on p.id = r.user_id
    where r.played_at >= since and not p.hide_from_board
      and not exists (select 1 from bans b where b.user_id = r.user_id and b.lifted_at is null and (b.until is null or b.until > now()))
    group by p.id
    having sum(r.score) > 0
    order by 7 desc, 3 asc
    limit least(greatest(p_limit, 1), 200);
end $$;
grant execute on function public.leaderboard_top(text, text, int) to anon, authenticated;

create or replace function public.my_stats() returns table (points bigint, games bigint, wins bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(sum(score), 0)::bigint,
         (count(*) filter (where game_id not in ('badge-bonus','admin-adjust')))::bigint,
         (count(*) filter (where game_id not in ('badge-bonus','admin-adjust') and rank = 1 and (score > 0 or players = 1)))::bigint
  from results where user_id = auth.uid();
$$;
grant execute on function public.my_stats() to authenticated;

drop function if exists public.find_player(text);
create function public.find_player(p_query text) returns table (user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, verified boolean, relation text)
language sql stable security definer set search_path = public as $$
  select p.id, p.uid_num, p.username,
         case when p.show_avatar then p.avatar_emoji end, case when p.show_avatar then p.avatar_color end, case when p.show_avatar then p.avatar_url end, p.verified,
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

drop function if exists public.my_friends();
create function public.my_friends() returns table (user_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, verified boolean, status text)
language sql stable security definer set search_path = public as $$
  select p.id, p.uid_num, p.username, p.avatar_emoji, p.avatar_color, p.avatar_url, p.verified,
         case f.status when 'accepted' then 'friend' else case when f.user_id = auth.uid() then 'outgoing' else 'incoming' end end
  from friendships f join profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  where auth.uid() in (f.user_id, f.friend_id);
$$;
grant execute on function public.my_friends() to authenticated;

-- 5) Friend chat -----------------------------------------------------------------
create table if not exists messages (
  id bigserial primary key,
  from_id uuid not null references profiles(id) on delete cascade,
  to_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists messages_pair_idx on messages (least(from_id, to_id), greatest(from_id, to_id), id desc);
create index if not exists messages_unread_idx on messages (to_id) where read_at is null;
alter table messages enable row level security;
drop policy if exists "own messages read" on messages;
create policy "own messages read" on messages for select using (auth.uid() in (from_id, to_id));

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where status = 'accepted' and ((user_id = a and friend_id = b) or (user_id = b and friend_id = a)));
$$;

create or replace function public.send_message(p_to uuid, p_body text) returns bigint
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); b text := trim(coalesce(p_body, '')); new_id bigint;
begin
  if me is null then raise exception 'login'; end if;
  if char_length(b) = 0 or char_length(b) > 1000 then raise exception 'bad message'; end if;
  if not public.are_friends(me, p_to) then raise exception 'not friends'; end if;
  if exists (select 1 from bans where user_id = me and lifted_at is null and (until is null or until > now())) then raise exception 'banned'; end if;
  if (select count(*) from messages where from_id = me and created_at > now() - interval '10 seconds') >= 10 then raise exception 'slow down'; end if;
  insert into messages (from_id, to_id, body) values (me, p_to, b) returning id into new_id;
  return new_id;
end $$;

create or replace function public.chat_thread(p_other uuid, p_after bigint default 0) returns setof messages
language sql stable security definer set search_path = public as $$
  select * from (select * from messages
    where id > p_after and ((from_id = auth.uid() and to_id = p_other) or (from_id = p_other and to_id = auth.uid()))
    order by id desc limit 300) t order by id asc;
$$;

create or replace function public.chat_mark_read(p_other uuid) returns void
language sql security definer set search_path = public as $$
  update messages set read_at = now() where to_id = auth.uid() and from_id = p_other and read_at is null;
$$;

create or replace function public.chat_list() returns table (
  other_id uuid, uid_num bigint, username text, avatar_emoji text, avatar_color text, avatar_url text, verified boolean, last_seen timestamptz,
  last_body text, last_at timestamptz, last_from_me boolean, unread bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.uid_num, p.username, p.avatar_emoji, p.avatar_color, p.avatar_url, p.verified, p.last_seen,
         m.body, m.created_at, (m.from_id = auth.uid()),
         (select count(*) from messages x where x.from_id = p.id and x.to_id = auth.uid() and x.read_at is null)
  from friendships f
  join profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  left join lateral (select body, created_at, from_id from messages
                     where (from_id = auth.uid() and to_id = p.id) or (from_id = p.id and to_id = auth.uid()) order by id desc limit 1) m on true
  where f.status = 'accepted' and auth.uid() in (f.user_id, f.friend_id)
  order by m.created_at desc nulls last, p.username;
$$;

create or replace function public.chat_unread_total() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from messages where to_id = auth.uid() and read_at is null;
$$;
grant execute on function public.are_friends(uuid, uuid), public.send_message(uuid, text), public.chat_thread(uuid, bigint), public.chat_mark_read(uuid), public.chat_list(), public.chat_unread_total() to authenticated;
