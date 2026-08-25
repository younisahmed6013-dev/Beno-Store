-- BENO STORE: orders database + admin roles
-- Run this migration in Supabase SQL Editor, or with the Supabase CLI.

create extension if not exists pgcrypto;

-- Order lifecycle states managed by the admin dashboard.
do $$
begin
  create type public.order_status as enum (
    'new',
    'contacted',
    'in_progress',
    'completed',
    'cancelled'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'viewer' check (role in ('viewer', 'staff', 'admin')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (char_length(phone) between 6 and 32),
  interest text not null default 'استشارة عامة' check (char_length(interest) <= 140),
  location text check (location is null or char_length(location) <= 140),
  message text check (message is null or char_length(message) <= 1000),
  source text not null default 'website' check (char_length(source) <= 50),
  status public.order_status not null default 'new',
  internal_note text check (internal_note is null or char_length(internal_note) <= 2000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_created_at_idx on public.orders (status, created_at desc);
create index if not exists orders_phone_idx on public.orders (phone);

-- Reusable timestamp trigger.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

-- Every new Supabase Auth user receives a non-privileged profile.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.email),
    'viewer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Row Level Security is intentionally strict. Browser users cannot read or write
-- orders directly. All order access goes through authenticated Vercel API routes
-- using the secret key, which is never sent to the browser.
alter table public.profiles enable row level security;
alter table public.orders enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

-- There are deliberately no direct policies on public.orders.
-- The server-side secret-key API bypasses RLS after it has performed server-side checks.

-- FIRST ADMIN SETUP ------------------------------------------------------------
-- 1) Create the administrator in Supabase Dashboard → Authentication → Users.
-- 2) Replace YOUR_ADMIN_EMAIL below and execute this statement once:
--
-- update public.profiles
-- set role = 'admin'
-- where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
--
-- You can also use ADMIN_ALLOWED_EMAILS in Vercel environment variables as a
-- temporary fallback while completing role setup.
