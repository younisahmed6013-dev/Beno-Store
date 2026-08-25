-- BENO STORE: database security hardening
-- Run after 0001_orders_admin.sql.

-- Prevent direct browser roles from ever operating on orders. The Vercel backend
-- uses the Supabase secret key only after doing server-side auth,
-- origin checks, rate limiting, and validation.
revoke all privileges on table public.orders from anon, authenticated;

-- Keep direct browser access governed by Row Level Security even if default
-- grants or future migrations change elsewhere in the project.
alter table public.orders enable row level security;
alter table public.profiles enable row level security;

-- No SELECT / INSERT / UPDATE / DELETE policy is intentionally created for
-- public.orders. A leaked Supabase publishable key alone therefore cannot read or
-- change customer orders.
--
-- Do not revoke trigger-function privileges here: the Supabase Auth user
-- creation trigger must remain able to create a default profile safely.
