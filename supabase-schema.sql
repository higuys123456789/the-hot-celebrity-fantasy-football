create extension if not exists pgcrypto;
create table public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.league_members (
  league_id uuid not null references public.leagues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  team_name text not null,
  joined_at timestamptz not null default now(),
  primary key (league_id,user_id)
);
create table public.draft_picks (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  celebrity_id text not null,
  pick_number int not null check (pick_number between 1 and 7),
  created_at timestamptz not null default now(),
  unique(league_id,user_id,pick_number),
  unique(league_id,celebrity_id)
);
create table public.votes (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  celebrity_id text not null,
  created_at timestamptz not null default now(),
  unique(league_id,user_id,celebrity_id)
);
create or replace function public.is_league_member(p_league_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.league_members where league_id=p_league_id and user_id=auth.uid()); $$;
create or replace function public.find_league_by_invite(p_code text)
returns table(id uuid, name text, invite_code text)
language sql stable security definer set search_path = public
as $$ select l.id,l.name,l.invite_code from public.leagues l where upper(l.invite_code)=upper(p_code) limit 1; $$;
grant execute on function public.find_league_by_invite(text) to authenticated;
grant execute on function public.is_league_member(uuid) to authenticated;

alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
alter table public.draft_picks enable row level security;
alter table public.votes enable row level security;
create policy "members or owner view leagues" on public.leagues for select using (public.is_league_member(id) or owner_id=auth.uid());
create policy "signed-in users create leagues" on public.leagues for insert with check (owner_id=auth.uid());
create policy "members view league membership" on public.league_members for select using (public.is_league_member(league_id));
create policy "users join themselves" on public.league_members for insert with check (user_id=auth.uid());
create policy "members view picks" on public.draft_picks for select using (public.is_league_member(league_id));
create policy "members draft for themselves" on public.draft_picks for insert with check (user_id=auth.uid() and public.is_league_member(league_id));
create policy "members view votes" on public.votes for select using (public.is_league_member(league_id));
create policy "members vote for themselves" on public.votes for insert with check (user_id=auth.uid() and public.is_league_member(league_id));
alter publication supabase_realtime add table public.votes;
