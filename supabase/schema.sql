-- DUSTBOUND RUN: public leaderboard
-- Run this in Supabase SQL Editor after creating a project.

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  player_name text not null check (char_length(player_name) between 1 and 18),
  score integer not null check (score >= 0 and score <= 10000000),
  avatar_id text not null check (avatar_id in ('sprout', 'comet', 'ember', 'moss', 'byte', 'luna', 'pebble', 'volt')),
  avatar_color text not null,
  created_at timestamptz not null default now()
);

create index if not exists scores_score_created_idx
  on public.scores (score desc, created_at asc);

alter table public.scores enable row level security;

-- Public game: anyone can read the public leaderboard and submit a score.
-- Important: browser-submitted scores can be forged. Add server-side validation
-- (for example an Edge Function) before treating rankings as competitive.
drop policy if exists "Anyone can read leaderboard" on public.scores;
create policy "Anyone can read leaderboard"
  on public.scores for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can submit a score" on public.scores;
create policy "Anyone can submit a score"
  on public.scores for insert
  to anon, authenticated
  with check (
    char_length(player_name) between 1 and 18
    and score between 0 and 10000000
    and avatar_id in ('sprout', 'comet', 'ember', 'moss', 'byte', 'luna', 'pebble', 'volt')
    and avatar_color ~ '^#[0-9A-Fa-f]{6}$'
  );

-- Ensure the browser roles can reach the table; RLS still enforces row policies.
grant select, insert on public.scores to anon, authenticated;
