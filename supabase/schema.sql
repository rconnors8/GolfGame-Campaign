-- One Shot Golf: Campaign Mode schema.
-- Run this first in the Supabase SQL editor of the SEPARATE campaign project.

create extension if not exists pgcrypto;

create table team_members (
  user_id uuid primary key references auth.users (id),
  display_name text not null,
  color text not null
);

create table completions (
  id uuid primary key default gen_random_uuid(),
  quest_id text not null,
  phase int not null,
  user_id uuid not null references team_members (user_id),
  together boolean not null default false,
  xp int not null,
  proof_link text,
  proof_image_path text,
  proof_number numeric,
  cost_usd numeric,
  note text,
  completed_at timestamptz not null default now()
);

create table metrics (
  id uuid primary key default gen_random_uuid(),
  week_start date not null unique,
  day7_return_pct numeric,
  shares_per_round numeric,
  from_shares_pct numeric,
  daily_players numeric,
  active_groups int,
  video_views int,
  note text,
  entered_by uuid references team_members (user_id),
  created_at timestamptz not null default now()
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  completion_id uuid references completions (id) on delete set null,
  category text not null,
  payee text,
  amount_usd numeric not null,
  new_players int,
  receipt_path text,
  paid_by uuid references team_members (user_id),
  paid_at timestamptz not null default now()
);

create table budget (
  id int primary key default 1,
  total_usd numeric not null default 0
);
insert into budget (id, total_usd) values (1, 0) on conflict do nothing;

create table gate_overrides (
  id uuid primary key default gen_random_uuid(),
  phase int not null,
  reason text not null,
  user_id uuid references team_members (user_id),
  created_at timestamptz not null default now()
);

create table badges (
  user_id uuid references team_members (user_id),
  badge_id text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create table comments (
  id uuid primary key default gen_random_uuid(),
  completion_id uuid references completions (id) on delete cascade,
  user_id uuid references team_members (user_id),
  body text not null,
  created_at timestamptz not null default now()
);

-- Weekly "Major" day: either player may call one per week (Monday start, Eastern).
create table major_days (
  day date primary key,
  week_start date not null unique,
  called_by uuid references team_members (user_id),
  created_at timestamptz not null default now()
);

create index on completions (completed_at desc);
create index on completions (quest_id);
