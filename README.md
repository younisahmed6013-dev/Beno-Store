# BENO STORE Website

A fast, static Arabic RTL landing page for BENO STORE's Starlink and satellite-internet services.

## Project structure

```text
.
├── index.html                 # Main semantic landing page and SEO metadata
├── css/
│   └── main.css               # Responsive SaaS UI styles
├── js/
│   └── main.js                # Navigation, form, accordion, and UI interactions
├── assets/
│   ├── icons/                 # Favicons, PWA icons, Safari and Windows icons
│   ├── images/                # Product imagery
│   │   └── qr/                # QR code image assets
│   ├── social/                # Open Graph / social preview artwork
│   └── vendor/fontawesome/    # Locally hosted Font Awesome CSS and webfonts
├── public/
│   └── favicon.ico            # Vercel / public-directory favicon copy
├── robots.txt                 # Crawler rules
├── sitemap.xml                # XML sitemap
├── llms.txt                   # AI / GEO discovery summary
├── site.webmanifest           # PWA manifest
├── browserconfig.xml          # Microsoft tile config
└── favicon.ico                # Standard root favicon URL
```

## Local preview

```bash
python3 -m http.server 8000 --bind 0.0.0.0
```

Then open `http://localhost:8000`.

## Deployment and indexing checklist

1. Deploy the project as a static site on Vercel.
2. Ensure **Vercel Deployment Protection is disabled** for the public production URL; otherwise visitors, search bots, social crawlers, and AI crawlers cannot access the site.
3. When a final custom domain is available, replace the current Vercel URL in:
   - `index.html` (canonical, Open Graph, Twitter, and JSON-LD URLs)
   - `robots.txt`
   - `sitemap.xml`
   - `llms.txt`
4. Submit `https://YOUR-DOMAIN/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## SEO assets

- Social image: `assets/social/og-benostore-starlink.png` (1200 × 630)
- Product image: `assets/images/starlink-dish.png`
- QR code: `assets/images/qr/beno-store-website-qr.png`
- Standard favicon URL: `/favicon.ico`
