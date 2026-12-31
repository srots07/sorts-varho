create table if not exists public.place_votes (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  place_name text not null,
  voter_name text not null default 'Friend',
  vote int not null check (vote in (1, -1)),
  created_at timestamptz not null default now()
);

create index if not exists place_votes_trip_idx on public.place_votes(trip_id, place_name);

alter table public.place_votes enable row level security;

create policy "Votes readable on public trips"
  on public.place_votes for select
  to anon, authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.is_public = true));

create policy "Votes insertable on public trips"
  on public.place_votes for insert
  to anon, authenticated
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.is_public = true));
