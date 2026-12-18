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
