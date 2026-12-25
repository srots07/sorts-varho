-- Accounts and trip plans. This file is enough by itself: paste it into Supabase > SQL Editor > Run.
-- It can be run again without losing anything.

-- 1. One row for each account. Email and password are kept by Supabase itself (auth.users); the password only as a hash.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) <= 60),
  phone text check (phone ~ '^\+91[6-9][0-9]{9}$'),
  email text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (auth.uid() = id);

-- Makes the row when somebody signs up, and keeps the email right when it changes.
create or replace function public.keep_profile() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  given_phone text := new.raw_user_meta_data ->> 'phone';
begin
  insert into public.profiles (id, name, phone, email) values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(coalesce(new.email, ''), '@', 1)), 60),
    case when given_phone ~ '^\+91[6-9][0-9]{9}$' then given_phone end,
    new.email
  ) on conflict (id) do update set email = excluded.email;
  return new;
end $$;
revoke execute on function public.keep_profile() from public, anon, authenticated;
drop trigger if exists keep_profile on auth.users;
create trigger keep_profile after insert or update of email on auth.users for each row execute function public.keep_profile();

-- People who signed up before this file was run.
insert into public.profiles (id, name, phone, email, created_at)
select id, left(coalesce(nullif(trim(raw_user_meta_data ->> 'name'), ''), split_part(coalesce(email, ''), '@', 1)), 60),
  case when raw_user_meta_data ->> 'phone' ~ '^\+91[6-9][0-9]{9}$' then raw_user_meta_data ->> 'phone' end, email, coalesce(created_at, now())
from auth.users on conflict (id) do nothing;

-- 2. The plans of each account: from, to and the other choices of the search form.
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  input jsonb not null, result jsonb, created_at timestamptz not null default now()
);
alter table public.trips add column if not exists from_place text generated always as (lower(left(input ->> 'from', 80))) stored;
alter table public.trips add column if not exists to_place text generated always as (lower(left(input ->> 'to', 80))) stored;
alter table public.trips add column if not exists travel_date text generated always as (left(input ->> 'startDate', 10)) stored;
-- Planning the same trip again replaces it instead of adding another row.
create unique index if not exists one_plan_per_trip on public.trips (user_id, from_place, to_place, travel_date);
create index if not exists trips_by_age on public.trips (created_at);

alter table public.trips enable row level security;
revoke all on public.trips from anon;
grant select, insert, update, delete on public.trips to authenticated;
grant all on public.trips to service_role;
drop policy if exists "own trips" on public.trips;
create policy "own trips" on public.trips for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- The six months count from the last time the trip was planned; the browser cannot set another date.
create or replace function public.stamp_trip() returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := now();
  return new;
end $$;
drop trigger if exists stamp_trip on public.trips;
create trigger stamp_trip before insert or update on public.trips for each row execute function public.stamp_trip();

-- 3. Every night, delete plans older than six months. The account itself stays.
create or replace function public.delete_old_trips() returns void language sql security definer set search_path = '' as $$
  delete from public.trips where created_at < now() - interval '6 months';
$$;
revoke execute on function public.delete_old_trips() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('delete-old-trips', '17 21 * * *', 'select public.delete_old_trips()');
