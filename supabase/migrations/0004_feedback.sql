create table if not exists public.plan_feedback (
  id uuid primary key default gen_random_uuid(),
  rating int not null check (rating between 1 and 5),
  note text,
  route_summary text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.place_reports (
  id uuid primary key default gen_random_uuid(),
  place_name text not null,
  destination text not null default '',
  reason text not null,
  note text,
  created_at timestamptz not null default now()
);

alter table public.plan_feedback enable row level security;
alter table public.place_reports enable row level security;

create policy "Anyone can insert plan feedback"
  on public.plan_feedback for insert
  to anon, authenticated
  with check (true);

create policy "Anyone can insert place reports"
  on public.place_reports for insert
  to anon, authenticated
  with check (true);
