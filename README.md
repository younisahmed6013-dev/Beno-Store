# BENO STORE Website

A static Arabic RTL landing page for BENO STORE's Starlink and satellite-internet services.

## Deployment-ready structure

```text
.
├── public/                         # Complete Vercel static web root
│   ├── index.html                  # Main semantic landing page + SEO metadata
│   ├── css/
│   │   └── main.css                # Responsive SaaS UI styles
│   ├── js/
│   │   └── main.js                 # Navigation, forms, accordion, interactions
│   ├── assets/
│   │   ├── icons/                  # Favicons, PWA, Safari, and Windows icons
│   │   ├── images/                 # Product image and QR code
│   │   │   └── qr/
│   │   ├── social/                 # Open Graph social preview artwork
│   │   └── vendor/fontawesome/     # Locally hosted Font Awesome CSS + webfonts
│   ├── favicon.ico                 # Standard `/favicon.ico`
│   ├── robots.txt                  # Crawler rules
│   ├── sitemap.xml                 # XML sitemap
│   ├── llms.txt                    # AI/GEO discovery summary
│   ├── site.webmanifest            # PWA manifest
│   └── browserconfig.xml           # Microsoft tile configuration
├── vercel.json                     # Cache header rules
├── README.md                       # Project and deployment notes
└── .gitignore
```

## Local preview

Run the server from the `public` directory so local behavior matches Vercel:

```bash
python3 -m http.server 8000 --bind 0.0.0.0 --directory public
```

Then open `http://localhost:8000`.

## Deploy to Vercel

This project deliberately places the entire live site in `public/`, which Vercel serves from the deployment root:

- `public/index.html` → `https://YOUR-DOMAIN/`
- `public/favicon.ico` → `https://YOUR-DOMAIN/favicon.ico`
- `public/robots.txt` → `https://YOUR-DOMAIN/robots.txt`
- `public/sitemap.xml` → `https://YOUR-DOMAIN/sitemap.xml`

Do **not** set Vercel's Output Directory to an empty or unrelated folder. For this static project, use the repository root and keep `public` as the deployable static directory.

## After deploying

1. Confirm `/` loads before sharing the deployment URL.
2. Confirm `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and `/favicon.ico` all return 200.
3. Ensure Vercel Deployment Protection is disabled for the public production URL; otherwise visitors, QR scanners, search engines, and AI crawlers cannot access the site.
4. When a final custom domain is available, replace the Vercel URL in `public/index.html`, `public/robots.txt`, `public/sitemap.xml`, and `public/llms.txt`.
5. Submit `https://YOUR-DOMAIN/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
