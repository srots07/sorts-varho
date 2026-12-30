alter table public.trips
  add column if not exists is_public boolean not null default false,
  add column if not exists share_token uuid unique default gen_random_uuid();

create index if not exists trips_share_token_idx on public.trips(share_token);

create policy "Public shared trips are readable"
  on public.trips for select
  using (is_public = true);
