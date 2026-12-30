-- Run once in the SQL editor of Supabase. Only the function "line" may touch these tables.
create table if not exists public.bear_players (id text primary key, v bigint not null default 0, d text, prev text, at timestamptz not null default now());
create table if not exists public.bear_tokens (h text primary key, id text not null references public.bear_players(id) on delete cascade, at timestamptz not null default now());
alter table public.bear_players enable row level security;
alter table public.bear_tokens enable row level security;
revoke all on public.bear_players, public.bear_tokens from anon, authenticated;
grant all on public.bear_players, public.bear_tokens to service_role;
