create table if not exists public.collab_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  kind text not null check (kind in ('checklist', 'note')),
  text text not null,
  is_done boolean not null default false,
  author_name text not null default 'Friend',
  created_at timestamptz not null default now()
);

create index if not exists collab_items_trip_idx on public.collab_items(trip_id, created_at);

alter table public.collab_items enable row level security;

create policy "Collab items readable on public trips"
  on public.collab_items for select
  to anon, authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.is_public = true));

create policy "Collab items insertable on public trips"
  on public.collab_items for insert
  to anon, authenticated
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.is_public = true));

create policy "Collab items updatable on public trips"
  on public.collab_items for update
  to anon, authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.is_public = true));
