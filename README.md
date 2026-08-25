# BENO STORE Website, Orders Backend, and Admin Dashboard

A static Arabic RTL landing page for BENO STORE's Starlink and satellite-internet services, backed by Vercel API functions and Supabase.

## Project structure

```text
.
├── public/                              # Complete Vercel static web root
│   ├── index.html                       # Main website + SEO metadata
│   ├── admin/                           # Protected orders-management UI
│   │   ├── index.html
│   │   ├── admin.css
│   │   └── admin.js
│   ├── css/main.css                     # Public site styles
│   ├── js/main.js                       # Public site interactions + order submission
│   ├── assets/
│   │   ├── icons/                       # Favicons, PWA, Safari, Windows icons
│   │   ├── images/                      # Product image and QR code
│   │   ├── social/                      # Open Graph image
│   │   └── vendor/fontawesome/          # Local Font Awesome CSS + webfonts
│   ├── favicon.ico
│   ├── robots.txt
│   ├── sitemap.xml
│   ├── llms.txt
│   ├── site.webmanifest
│   └── browserconfig.xml
├── api/                                 # Vercel serverless API endpoints
│   ├── orders.js                        # Public, validated order creation
│   ├── public-config.js                 # Safe Supabase browser config endpoint
│   └── admin/orders.js                  # Authenticated order listing and updates
├── lib/                                 # Server-only shared helpers
│   ├── admin-auth.js
│   ├── http.js
│   ├── orders.js
│   ├── rate-limit.js
│   └── supabase.js
├── supabase/
│   ├── migrations/                      # Tables, RLS, roles, and security hardening
│   └── README.md                        # Supabase setup guide
├── .env                                 # Local secrets only — ignored by Git
├── .env.example                         # Safe environment-variable template
├── package.json
├── vercel.json                          # Vercel output and cache configuration
└── README.md
```

## Architecture

```text
Website contact form
       │ POST /api/orders
       ▼
Vercel serverless function
       │ secret key stays server-side
       ▼
Supabase orders table
       ▲
Vercel /api/admin/orders ◀── authenticated admin dashboard at /admin/
```

- Public visitors submit orders through `/api/orders`.
- The browser **never** receives the Supabase secret key.
- The dashboard signs in with Supabase Auth, then every API request is verified server-side.
- Only `admin` / `staff` profiles, or temporary `ADMIN_ALLOWED_EMAILS`, can read or update orders.
- The `orders` table has strict RLS with no direct browser policies.

## First-time Supabase setup

1. Create a Supabase project.
2. Open **SQL Editor** and run `supabase/migrations/0001_orders_admin.sql`, then `supabase/migrations/0002_security_hardening.sql`.
3. Create an email/password user in **Authentication → Users**.
4. Promote that user to `admin` using the command documented at the bottom of the first migration.
5. Copy `.env.example` to `.env` and fill in your Supabase values.
6. Add the same values in **Vercel → Project → Settings → Environment Variables** for Production and Preview.

Detailed instructions: [`supabase/README.md`](supabase/README.md)

## Required environment variables

```text
SUPABASE_URL
SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
SUPABASE_JWKS_URL
ADMIN_ALLOWED_EMAILS
```

The server functions use `@supabase/server/core`: `createAdminClient()` reads the URL and secret key only on the server, while `verifyCredentials()` validates dashboard bearer tokens against `SUPABASE_JWKS_URL`. `/api/public-config` deliberately returns only the URL and publishable key needed by the browser login flow.

> `SUPABASE_SECRET_KEY` is a server secret. Never add it to `public/`, browser JavaScript, Git, or a frontend configuration file.

### Optional private administrator record

`.env` and `.env.example` now also contain `ADMIN_LOGIN_EMAIL` and `ADMIN_LOGIN_PASSWORD`. They are intentionally **not consumed** by browser JavaScript or API routes: the dashboard continues to authenticate against Supabase Auth, and roles remain server-checked. Use them only as a private deployment/operator record if needed; never expose either value in `public/`, `/api/public-config`, Git, or a client-side environment variable.

## Run locally

Install dependencies:

```bash
npm install
```

Then use Vercel's local runtime, which serves both `public/` and `/api/*` functions:

```bash
npm run dev
```

Open:

```text
http://localhost:3000/
http://localhost:3000/admin/
```

A simple Python web server is sufficient for visual-only static testing, but it cannot run the Vercel API functions.

## Deploy to Vercel

1. Push the **repository root** to Git and import or redeploy it in Vercel. Do not set Vercel’s project Root Directory to `public/`, because Vercel must also see the root-level `api/` and `lib/` folders.
2. Vercel uses `public/` as the static output directory via `vercel.json` and automatically detects the root-level API functions.
3. Add the Supabase environment variables in Vercel before testing forms or `/admin/`.
4. Redeploy after adding the variables.
5. Verify these production routes:

```text
/
/admin/
/api/public-config
/robots.txt
/sitemap.xml
/favicon.ico
```

Disable Vercel Deployment Protection for the public production domain if customers, QR scans, search engines, and AI crawlers must access the website.

## Public URL and QR destination

The canonical URL, structured data, sitemap, crawler files, and QR asset are set to:

```text
https://www.benostor.com/
```

Keep this URL live and publicly reachable (without Vercel Deployment Protection) so QR scans, search engines, and AI crawlers can access it. If the domain ever changes, update `public/index.html`, `public/robots.txt`, `public/sitemap.xml`, and `public/llms.txt` together, then regenerate the QR code.

## Security controls

- **XSS:** Admin order data is escaped before it is rendered into table HTML; detail data uses `textContent`. The site also sends a restrictive Content Security Policy and browser security headers.
- **SQL / query injection:** The backend uses the Supabase query builder rather than raw SQL. Order text is length-limited, control characters are removed, UUIDs/status values are allowlisted, and search terms are restricted before they enter PostgREST filter syntax.
- **Database isolation:** `orders` is protected by RLS and direct `anon` / `authenticated` privileges are revoked. Only server-side API functions using the secret key can access it after authorization checks.
- **CSRF / cross-origin posts:** State-changing endpoints require JSON and verify browser origins against the active host plus `SITE_URL` / `ALLOWED_ORIGINS`.
- **Abuse control:** Public order creation has a honeypot and a best-effort per-instance rate limit. For high-volume traffic, add Cloudflare Turnstile and a shared Upstash/Vercel Firewall rate limit.
- **Admin access:** `/admin/` has no-index metadata and headers. The dashboard needs Supabase Auth plus an `admin` or `staff` role on the server.
- **Secrets:** `.env` is ignored by Git. Never expose the secret key in `public/`.

> This project runs on Vercel and does not run an SSH daemon. The hardening above treats “SSH” as the likely typo for **XSS**. If you meant SSH hardening for a separate VPS, server, or Git host, provide that environment separately.
