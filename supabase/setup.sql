-- KIT DESIGNA: votes, club requests and ratings
-- Supabase > SQL Editor > New query > paste all > Run (once).
-- Visitors (anon key) can only INSERT and read the totals, never the raw rows.

create table if not exists public.votes (
  id bigint generated always as identity primary key,
  poll text not null check (char_length(poll) between 1 and 40),
  option text not null check (char_length(option) between 1 and 60),
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id bigint generated always as identity primary key,
  club text not null check (char_length(btrim(club)) between 2 and 40),
  created_at timestamptz not null default now()
);

create table if not exists public.ratings (
  id bigint generated always as identity primary key,
  kit text not null check (char_length(kit) between 1 and 40),
  score smallint not null check (score between 1 and 10),
  created_at timestamptz not null default now()
);

alter table public.votes enable row level security;
alter table public.requests enable row level security;
alter table public.ratings enable row level security;

drop policy if exists "anyone can vote" on public.votes;
create policy "anyone can vote" on public.votes for insert to anon with check (true);
drop policy if exists "anyone can request" on public.requests;
create policy "anyone can request" on public.requests for insert to anon with check (true);
drop policy if exists "anyone can rate" on public.ratings;
create policy "anyone can rate" on public.ratings for insert to anon with check (true);

-- totals only (views run with the owner's rights, so the raw tables stay closed)
create or replace view public.vote_counts as
  select poll, option, count(*)::int as votes from public.votes group by poll, option;

create or replace view public.request_top as
  select initcap(lower(btrim(club))) as club, count(*)::int as requests
  from public.requests
  where created_at > now() - interval '60 days'
  group by lower(btrim(club)), initcap(lower(btrim(club)))
  order by requests desc, club
  limit 20;

create or replace view public.rating_stats as
  select kit, round(avg(score)::numeric, 2) as avg_score, count(*)::int as ratings
  from public.ratings group by kit;

revoke all on public.votes, public.requests, public.ratings from anon;
grant insert on public.votes, public.requests, public.ratings to anon;
grant select on public.vote_counts, public.request_top, public.rating_stats to anon;
