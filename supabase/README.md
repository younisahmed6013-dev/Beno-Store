# Supabase setup for BENO STORE

## 1. Create a Supabase project

Create a new Supabase project, then open **Project Settings → API** and collect:

- Project URL
- **Publishable key** (safe to use for the browser sign-in request)
- **Secret key** (**server secret — never expose in browser code**)
- JWKS URL, normally `https://YOUR_PROJECT_REF.supabase.co/auth/v1/.well-known/jwks.json`

## 2. Run the database migration

Open **SQL Editor** in Supabase and run these migrations in order:

```text
supabase/migrations/0001_orders_admin.sql
supabase/migrations/0002_security_hardening.sql
```

This creates:

- `orders` — website enquiries and order-management data
- `profiles` — user roles (`viewer`, `staff`, `admin`)
- RLS policies and timestamp triggers
- A trigger that creates a viewer profile for every new auth account

## 3. Create the first dashboard account

1. Go to **Authentication → Users → Add user**.
2. Create an email/password account for the owner or manager.
3. In SQL Editor, run the commented `update public.profiles` command at the bottom of the migration, replacing `YOUR_ADMIN_EMAIL`.
4. Confirm the profile role is `admin`.

## 4. Configure local environment variables

Copy `.env.example` to `.env`, then fill in the real values:

```bash
cp .env.example .env
```

## 5. Configure Vercel environment variables

In **Vercel → Project → Settings → Environment Variables**, add these values for Production and Preview:

```text
SUPABASE_URL
SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
SUPABASE_JWKS_URL
ADMIN_ALLOWED_EMAILS
```

The Vercel functions use `@supabase/server/core`. `createAdminClient()` receives the secret key server-side for privileged order operations; `verifyCredentials()` validates admin bearer tokens against the JWKS URL before the server checks the profile role.

`SUPABASE_SECRET_KEY` must only exist in Vercel server-side environment variables. Never add it to a public HTML, JavaScript, or client-side config file.

## Dashboard URL

After deployment, open:

```text
https://YOUR-DOMAIN/admin/
```

The admin dashboard signs in through Supabase Auth. It then calls protected Vercel API routes, which verify the session and the manager role before reading or updating orders.
