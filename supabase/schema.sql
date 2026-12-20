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
