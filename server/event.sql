-- Tables and the draw for the function "event". Run once in the SQL editor of Supabase. Only the function may touch them.
-- A new activity is one row in bear_events: pass = SHA-256 of the pass that event.js makes from the server's key; opens, draws, ends = times; prizes = how many win.
create table if not exists public.bear_events (id text primary key, pass text not null, opens timestamptz not null default now(), draws timestamptz not null, ends timestamptz not null, prizes integer not null, drawn timestamptz);
create table if not exists public.bear_entries (ev text not null references public.bear_events(id) on delete cascade, num smallint not null check (num between 0 and 99), who text not null, line text, name text not null, ip text, at timestamptz not null default now(), prize integer, code text, primary key (ev, num), unique (ev, who), unique (ev, line));
alter table public.bear_events add column if not exists need_line boolean not null default false; -- only those who are signed in with LINE may pick
alter table public.bear_events enable row level security;
alter table public.bear_entries enable row level security;
revoke all on public.bear_events, public.bear_entries from anon, authenticated;
grant all on public.bear_events, public.bear_entries to service_role;
-- One number each, each number once. The first question after the time of the draw makes the draw, among the numbers that were picked; it is made only once.
create or replace function public.bear_event(p_ev text, p_pass text, p_who text, p_line text, p_num integer, p_name text, p_ip text) returns jsonb language plpgsql set search_path = '' as $$
declare e public.bear_events; m public.bear_entries; err text; t timestamptz := clock_timestamp();
begin
  select * into e from public.bear_events where id = p_ev for update;
  if not found or e.pass <> p_pass then return jsonb_build_object('error', 'key'); end if;
  t := clock_timestamp();
  if e.drawn is null and t >= e.draws then
    with w as (select num, row_number() over (order by r) as p from (select num, gen_random_uuid() as r from public.bear_entries where ev = e.id) x order by p limit e.prizes)
    update public.bear_entries n set prize = w.p, code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)) from w where n.ev = e.id and n.num = w.num;
    update public.bear_events set drawn = t where id = e.id; e.drawn := t;
  end if;
  select * into m from public.bear_entries where ev = e.id and (who = p_who or line = p_line) order by at limit 1;
  if m.num is not null and m.line is null and p_line is not null then update public.bear_entries set line = p_line where ev = e.id and num = m.num; end if;
  if p_num is not null and m.num is null then
    if t < e.opens or t >= e.draws then err := 'closed';
    elsif e.need_line and p_line is null then err := 'line';
    else
      insert into public.bear_entries (ev, num, who, line, name, ip) values (e.id, p_num, p_who, p_line, p_name, p_ip) on conflict do nothing returning * into m;
      if m.num is null then err := 'taken'; end if;
    end if;
  end if;
  return jsonb_strip_nulls(jsonb_build_object('error', err, 'now', floor(extract(epoch from t) * 1000), 'draws', floor(extract(epoch from e.draws) * 1000), 'ends', floor(extract(epoch from e.ends) * 1000), 'drawn', e.drawn is not null, 'need', e.need_line and p_line is null,
    'taken', (select coalesce(jsonb_agg(num order by num), '[]') from public.bear_entries where ev = e.id),
    'mine', case when m.num is not null then jsonb_build_object('num', m.num, 'name', m.name, 'prize', m.prize, 'code', m.code) end,
    'won', case when e.drawn is not null and t < e.ends then (select coalesce(jsonb_agg(jsonb_build_object('prize', prize, 'num', num, 'name', name) order by prize), '[]') from public.bear_entries where ev = e.id and prize is not null) end));
end $$;
revoke all on function public.bear_event(text, text, text, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.bear_event(text, text, text, text, integer, text, text) to service_role;
