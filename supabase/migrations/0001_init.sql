create extension if not exists postgis;

create table states (name text primary key, is_ut boolean not null default false, bus_company text, bus_url text);

create table destinations (
  id uuid primary key default gen_random_uuid(),
  name text not null, state text not null references states(name),
  location geography(Point, 4326) not null, zone text not null,
  month_ratings char(12), famous_food text[] not null default '{}',
  unique (name, state)
);

create table places (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid references destinations(id) on delete cascade,
  name text not null, kind text not null, location geography(Point, 4326) not null,
  opens time, closes time, minutes int, fee numeric, -- null means unknown, not free
  source text not null, last_checked_at date
);

create table stops (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('fuel','ev','food','toilet','hotel','hospital','police')),
  name text not null, location geography(Point, 4326) not null, details jsonb not null default '{}',
  source text not null, source_id text, last_checked_at date, unique (source, source_id)
);

create table rules (
  id text primary key, title text not null, detail text not null, url text,
  area geography(Polygon, 4326), states text[], months int[], closed_from time, closed_to time,
  source text, last_checked_at date
);

create table trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  input jsonb not null, result jsonb, created_at timestamptz not null default now()
);

create index on destinations using gist (location);
create index on places using gist (location);
create index on stops using gist (location);
create index on rules using gist (area);

-- Public catalogue is read-only to clients; trips belong to their owner.
alter table states enable row level security;
alter table destinations enable row level security;
alter table places enable row level security;
alter table stops enable row level security;
alter table rules enable row level security;
alter table trips enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select on states, destinations, places, stops, rules to anon, authenticated;
grant select, insert, update, delete on trips to authenticated;
grant all on states, destinations, places, stops, rules, trips to service_role;

create policy "read states" on states for select using (true);
create policy "read destinations" on destinations for select using (true);
create policy "read places" on places for select using (true);
create policy "read stops" on stops for select using (true);
create policy "read rules" on rules for select using (true);
create policy "own trips" on trips for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
