-- POKIPLAY — Supabase schema for going live (auth, rooms, realtime, leaderboards).
-- Run in the Supabase SQL editor, then set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (char_length(username) between 3 and 16),
  bio text default '',
  avatar_emoji text default '😎',
  avatar_color text default 'lime',
  created_at timestamptz default now()
);

create table if not exists rooms (
  code text primary key,
  name text not null,
  game_id text not null,
  host_id uuid references profiles(id),
  max_players int not null default 4,
  is_public boolean not null default false,
  status text not null default 'lobby' check (status in ('lobby','playing','finished')),
  rounds int not null default 2,
  state jsonb not null default '{}'::jsonb,  -- live scores / turn pointer
  created_at timestamptz default now()
);

create table if not exists room_players (
  room_code text references rooms(code) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  ready boolean default false,
  last_seen timestamptz default now(),
  primary key (room_code, user_id)
);

create table if not exists results (
  id bigint generated always as identity primary key,
  user_id uuid references profiles(id) on delete cascade,
  game_id text not null,
  score int not null,
  rank int,
  players int,
  played_at timestamptz default now()
);

create table if not exists friendships (
  user_id uuid references profiles(id) on delete cascade,
  friend_id uuid references profiles(id) on delete cascade,
  status text not null check (status in ('pending','accepted')),
  primary key (user_id, friend_id)
);

alter table profiles enable row level security;
alter table rooms enable row level security;
alter table room_players enable row level security;
alter table results enable row level security;
alter table friendships enable row level security;

create policy "profiles readable" on profiles for select using (true);
create policy "own profile" on profiles for all using (auth.uid() = id);
create policy "rooms readable" on rooms for select using (true);
create policy "host manages room" on rooms for all using (auth.uid() = host_id);
create policy "players readable" on room_players for select using (true);
create policy "join/leave self" on room_players for all using (auth.uid() = user_id);
create policy "own results" on results for all using (auth.uid() = user_id);
create policy "leaderboard read" on results for select using (true);
create policy "own friendships" on friendships for all using (auth.uid() in (user_id, friend_id));

-- Enable Realtime for lobby sync:
alter publication supabase_realtime add table rooms, room_players;

create or replace view leaderboard_weekly as
  select user_id, sum(score) as points from results where played_at > now() - interval '7 days' group by user_id order by points desc;
create or replace view leaderboard_all as
  select user_id, sum(score) as points from results group by user_id order by points desc;

-- ===================== ADMIN PANEL (moderation + content) =====================
alter table profiles add column if not exists role text not null default 'user' check (role in ('user','moderator','admin'));
alter table profiles add column if not exists banned boolean not null default false;
alter table profiles add column if not exists ban_reason text;
alter table profiles add column if not exists ban_until timestamptz;            -- null + banned = permanent
alter table profiles add column if not exists identity_status text not null default 'unverified' check (identity_status in ('unverified','pending','verified','rejected'));
alter table profiles add column if not exists identity_doc_type text;
alter table profiles add column if not exists identity_legal_name text;
alter table profiles add column if not exists identity_doc_last4 text;
alter table profiles add column if not exists identity_note text;

create table if not exists game_content (key text primary key, value jsonb not null, updated_at timestamptz default now());
create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(), at timestamptz default now(),
  admin_id uuid references profiles(id), action text not null, target text, detail text
);

create or replace function is_admin() returns boolean language sql stable security definer as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

alter table game_content enable row level security;
alter table audit_log enable row level security;
create policy "content readable" on game_content for select using (true);
create policy "admin writes content" on game_content for all using (is_admin()) with check (is_admin());
create policy "admin reads audit" on audit_log for select using (is_admin());
create policy "admin writes audit" on audit_log for insert with check (is_admin());
create policy "admin manages profiles" on profiles for all using (is_admin()) with check (is_admin());

-- IMPORTANT: the "own profile" policy above lets users update ANY column of their own row, including role/banned.
-- Replace it with this column-safe version before going live:
--   drop policy "own profile" on profiles;
--   create policy "own profile read"   on profiles for select using (auth.uid() = id);
--   create policy "own profile update" on profiles for update using (auth.uid() = id)
--     with check (auth.uid() = id and role = (select role from profiles where id = auth.uid())
--                 and banned = (select banned from profiles where id = auth.uid()));
-- Make yourself the first admin (run once in the SQL editor):
--   update profiles set role = 'admin' where id = '<your auth user uuid>';

-- ============================================================
-- GAME IMAGES (admin uploads) — public bucket, admin-only writes
-- Run once in the Supabase SQL editor.
-- ============================================================
insert into storage.buckets (id, name, public) values ('game-art', 'game-art', true) on conflict (id) do nothing;
drop policy if exists "game art public read" on storage.objects;
drop policy if exists "game art admin insert" on storage.objects;
drop policy if exists "game art admin update" on storage.objects;
drop policy if exists "game art admin delete" on storage.objects;
create policy "game art public read" on storage.objects for select using (bucket_id = 'game-art');
create policy "game art admin insert" on storage.objects for insert with check (bucket_id = 'game-art' and public.is_admin());
create policy "game art admin update" on storage.objects for update using (bucket_id = 'game-art' and public.is_admin());
create policy "game art admin delete" on storage.objects for delete using (bucket_id = 'game-art' and public.is_admin());

-- ============================================================
-- PROFILES FOR EVERY SIGN-UP + BANS + FEEDBACK INBOX
-- Run once in the Supabase SQL editor (needs the is_admin() function from the ADMIN PANEL section above).
-- ============================================================
alter table profiles alter column avatar_color set default 'brand';

-- 1) Every new sign-up automatically gets a profiles row (the app never created one before).
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare base text; uname text;
begin
  base := regexp_replace(coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1), 'player'), '[^A-Za-z0-9_]', '', 'g');
  if char_length(base) < 3 then base := 'player'; end if;
  uname := left(base, 12) || '_' || left(replace(new.id::text,'-',''), 3);
  insert into public.profiles (id, username) values (new.id, uname) on conflict (id) do nothing;
  return new;
exception when unique_violation then
  insert into public.profiles (id, username) values (new.id, 'player_' || left(replace(new.id::text,'-',''), 8)) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ...and everyone who already signed up gets one too.
insert into public.profiles (id, username)
select u.id, left(regexp_replace(coalesce(nullif(u.raw_user_meta_data->>'username',''), split_part(u.email,'@',1)), '[^A-Za-z0-9_]', '', 'g'), 12) || '_' || left(replace(u.id::text,'-',''), 3)
from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict do nothing;

-- 2) Bans. Kept in their own table so the reason is private: a player can only read THEIR OWN rows (profiles is readable by everyone).
create table if not exists bans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 300),
  issued_at timestamptz not null default now(),
  until timestamptz,                       -- null = permanent
  issued_by text default 'POKIPLAY Moderation',
  lifted_at timestamptz
);
create index if not exists bans_user_idx on bans (user_id, issued_at desc);
alter table bans enable row level security;
drop policy if exists "own bans readable" on bans;
drop policy if exists "admin manages bans" on bans;
create policy "own bans readable" on bans for select using (auth.uid() = user_id or is_admin());
create policy "admin manages bans" on bans for all using (is_admin()) with check (is_admin());
grant select, insert, update, delete on bans to authenticated;

-- 3) Feedback + reports from Settings → admin Inbox.
create table if not exists inbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('feedback','report')),
  category text,
  rating int check (rating between 1 and 5),
  target text,
  message text not null check (char_length(message) between 10 and 500),
  from_user uuid references profiles(id) on delete set null,
  from_name text,
  status text not null default 'new' check (status in ('new','seen','resolved')),
  created_at timestamptz default now()
);
alter table inbox enable row level security;
drop policy if exists "send feedback" on inbox;
drop policy if exists "admin reads inbox" on inbox;
drop policy if exists "admin updates inbox" on inbox;
create policy "send feedback" on inbox for insert with check (auth.uid() is not null and (from_user is null or from_user = auth.uid()));
create policy "admin reads inbox" on inbox for select using (is_admin());
create policy "admin updates inbox" on inbox for update using (is_admin()) with check (is_admin());
grant insert, select, update on inbox to authenticated;

-- ============================================================
-- REAL LEADERBOARD (daily / weekly / monthly / all-time)
-- Run once in the Supabase SQL editor. Replaces the old fake/demo rivals.
-- ============================================================
-- 1) A player may only ADD their own results. No update/delete, so points can never go down.
--    (The old "own results" policy allowed "for all", which let a user delete or rewrite their results.)
drop policy if exists "own results" on results;
drop policy if exists "own results insert" on results;
drop policy if exists "own results select" on results;
create policy "own results insert" on results for insert with check (auth.uid() = user_id and score between 0 and 10000);
create policy "own results select" on results for select using (auth.uid() = user_id);
-- "leaderboard read" (select using true) from above is kept, so everyone can read scores.
create index if not exists results_user_time_idx on results (user_id, played_at desc);
create index if not exists results_time_idx on results (played_at desc);

-- 2) One call returns the ranked board with names + avatars. Calendar periods in the viewer's time zone (week starts Monday).
create or replace function public.leaderboard_top(p_period text default 'weekly', p_tz text default 'UTC', p_limit int default 100)
returns table (user_id uuid, username text, avatar_emoji text, avatar_color text, points bigint, games bigint)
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
    select p.id, p.username, p.avatar_emoji, p.avatar_color, sum(r.score)::bigint, count(*)::bigint
    from results r join profiles p on p.id = r.user_id
    where r.played_at >= since
      and not exists (select 1 from bans b where b.user_id = r.user_id and b.lifted_at is null and (b.until is null or b.until > now()))
    group by p.id, p.username, p.avatar_emoji, p.avatar_color
    having sum(r.score) > 0
    order by 5 desc, 2 asc
    limit least(greatest(p_limit, 1), 200);
end $$;
grant execute on function public.leaderboard_top(text, text, int) to anon, authenticated;
