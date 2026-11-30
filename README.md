# THE GREAT MOYI BILLIARDS LTD — Website & Admin Platform

Full-stack Next.js 15 (App Router) site: public storefront + API backend + staff dashboard.
Colours: primary `#101820`, secondary `#E5B80B`.

## What's inside
| Area | Path | What it does |
|---|---|---|
| Home | `/` | Hero, featured tables, Smart Pooltables, services, ordering steps, location CTA |
| Catalog | `/products` | Filter by category, search, sort by price |
| Product page | `/products/[id]` | Details, sizes, WhatsApp order button, order form |
| Services | `/services` | All services + customization + booking form |
| Contact | `/contact` | Phone, WhatsApp, map, hours, contact form |
| Staff dashboard | `/admin` | Password login → view/manage customer requests, add/edit/delete products |
| API | `/api/products`, `/api/products/[id]` | Public GET, admin POST/PUT/DELETE |
| API | `/api/inquiries`, `/api/inquiries/[id]` | Public POST (orders/service/questions), admin GET/PATCH/DELETE |
| API | `/api/admin/login`, `/api/admin/logout` | Signed, httpOnly session cookie |

SEO: page metadata, `sitemap.xml`, `robots.txt`, LocalBusiness structured data.

## Run it
```bash
npm install
cp .env.example .env      # then edit the values (see below)
npm run dev               # http://localhost:3000
```
Production: `npm run build && npm start`

## Must-do before launch
Edit `.env`:
- `NEXT_PUBLIC_PHONE` — the shop phone number (shown on the site)
- `NEXT_PUBLIC_WHATSAPP` — WhatsApp number, digits only, e.g. `250788123456`
- `ADMIN_PASSWORD` and `ADMIN_SECRET` — for `/admin`
- `NEXT_PUBLIC_SITE_URL` — your real domain

## Product photos
Tables without a photo show a drawn pool table in the product's felt colour.
To add a real photo: put the file in `public/images/` (e.g. `public/images/pool-table.jpg`),
then in `/admin` → Products → Edit, set Image URL to `/images/pool-table.jpg`.

## Data storage
Products and customer requests are stored as JSON in `data/` (`products.json`, `inquiries.json`).
This works on any VPS / Node host (Hostinger VPS, DigitalOcean, Railway, Render with a disk).
On serverless hosts like Vercel the disk is read-only, so swap `lib/db.js` for a database
(e.g. Postgres/Supabase or MongoDB) — it's the only file that needs to change.
Back up the `data/` folder regularly.

Business details (address, hours, tagline) live in `lib/site.js`.
