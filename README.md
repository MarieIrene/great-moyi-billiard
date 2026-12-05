# Great Moyi Billiards: website and admin

Online shop, service bookings and staff dashboard for THE GREAT MOYI BILLIARDS LTD.
Built with Next.js 15, React 19, PostgreSQL and Prisma.

**Colours** (taken from the logo's gold finish): white `#FFFFFF` is the main background and `#F8F6F1` the soft one. Text is dark gray `#202020`. Gold `#E1A63E` is for buttons, headings, icons, borders and highlights, with champagne `#F1C053`, dark gold `#C98A2B` and light gold `#F9D271` for gradients. Small gold text uses the deeper `#8A5A12`, so it stays readable. They are set at the top of `app/globals.css`, and in `lib/site.js` for the pool table game and the offline page. The pool table drawings keep a charcoal body. Only the logo and uploaded photos have other colours.

**Logo:** `public/logo.webp` (website) and `public/logo.png` are made for white and light backgrounds. `public/logo-on-dark.webp` is for dark areas, such as the pool table cloth. The browser icon and sharing image are in `app/`.

## Run it

You need Node.js 20 or newer and PostgreSQL 14 or newer.

1. Create an empty PostgreSQL database, for example `great_moyi`.
2. Copy `.env.example` to `.env` (if you do not have a `.env` yet). Fill in `DATABASE_URL` with that database's user, password and name, and the other values.
3. Run:

```bash
npm install            # also prepares the Prisma database client
npm run db:migrate     # creates the tables
npm run db:seed        # adds the starting products, services and questions
npm run dev            # http://localhost:3000 (pages are prepared the first time they open, so the first click on each page is slower)
```

For production: `npm run db:migrate && npm run build && npm start`

`npm run db:seed` only fills empty tables, so running it again never undoes changes made in the admin. `npm run db:studio` opens Prisma Studio, a simple screen for looking at the tables.

## Logging in

Everyone uses the **Log in** button at the top of the website.

- **Staff** use `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` (and a second admin can use `ADMIN2_EMAIL` and `ADMIN2_PASSWORD`) and go to the dashboard. `/admin` also has its own login form. Changing either value, then restarting the app, logs out all staff.
- **Customers** create an account with their name, phone number and password (email is optional). They log in with their phone number or email, and see their orders and bookings in **My account**.

Customers must log in to order or book. To turn this off, use **Admin → Settings → Customer accounts**. Looking around, designing a table, sending messages and tracking with a reference never need an account. Staff can order and book for customers who call.

**Forgotten passwords:** there are no automatic emails or SMS messages, so staff create a new password in **Admin → Customers → Manage**. Phone numbers are not checked at sign-up. Call the account's number first, and send the new password only there. For the same reason, an account never shows older orders just because the phone number matches. The customer adds each one with its reference and phone number.

## Phone app (PWA)

Visitors can install the website on a phone or computer with **Install the app** in the footer or phone menu. Without internet, the app shows a page with the phone number and opens the website again when the connection returns. Pages are never saved on the device, so prices stay current and account details stay private.

Installing needs HTTPS (or localhost). The files are `app/manifest.js`, `public/sw.js`, `app/offline/route.js`, `components/InstallApp.js` and `public/icons/`.

## How an order works

1. The customer adds products to the cart, logs in and sends the order. They pay nothing yet.
2. Staff open the order, fill in any missing price and the delivery fee, then set it to **Confirmed**. This takes the items out of stock.
3. Staff press **Send update** to open WhatsApp with a ready-made message and a link to the Track page.
4. The customer pays with MoMo and enters the transaction ID. They can open the order from My account or the Track page.
5. Staff find that ID in the company's MoMo messages, then press **Mark as paid** in Payments.

MoMo payments are checked by staff. The site is not connected to the MoMo API.
There are no automatic emails or SMS messages. While it is open, the dashboard checks for new activity every 30 seconds.

Bookings work in a similar way. Each start time accepts a limited number of bookings, which is set in Settings.

## Pages

| Public | What it does |
|---|---|
| `/` | Landing page with a pool table that plays by itself or with the visitor, a 3D table that builds itself on scroll, an earnings calculator and a table name preview |
| `/products`, `/products/[id]` | Shop with search and filters, product details and reviews |
| `/checkout` | Order form for delivery or pickup |
| `/services`, `/book` | Services, and booking with a calendar and free times |
| `/customize` | Design a table and ask for a price |
| `/login`, `/register`, `/account` | Log in, create an account, and see orders, bookings and details |
| `/track` | Follow, pay for or cancel an order or booking (needs the reference and phone number, or the owner's login) |
| `/about`, `/contact`, `/faq`, `/reviews`, `/gallery`, `/privacy`, `/terms` | Company information |

| Admin | What it does |
|---|---|
| Overview | Work to do, money received, low stock, latest orders and next bookings |
| Orders, Bookings, Payments | Prices, status, team member, payments, printing and CSV export |
| Messages, Customers | Questions, table design requests and customer records. Manage an account to reset its password, block it or delete it |
| Products, Services, Gallery, Questions | Website content, photos and stock |
| Reviews | Approve or hide reviews before they appear |
| Settings | Contact details, MoMo details, booking times, closed days and social links |

## Before launch

1. In **Admin → Settings**, add the MoMo details. The phone and WhatsApp number is already set to +250 790 194 868.
2. In **Admin → Products**, add real photos. Products without one show a drawing. Check every price.
3. Ask the company to review the Terms, Privacy and Questions pages, including its guarantee and service areas.
4. In `.env`, set `NEXT_PUBLIC_SITE_URL` to the real domain **before** running `npm run build`.
5. Use HTTPS. In production, logging in and installing the app do not work over plain HTTP (except on localhost).
6. Run the site behind a reverse proxy such as Nginx that sets `X-Forwarded-For`. The limits on repeated requests depend on it.
7. Set up the production database (`npm run db:migrate` and `npm run db:seed`) and its daily backups.

## Database

Everything is stored in PostgreSQL, through Prisma: accounts, products, orders, bookings, payments, messages, reviews, settings and uploaded photos. The tables are described in `prisma/schema.prisma`.

- **Changing the tables:** edit `prisma/schema.prisma`, then run `npx prisma migrate dev --name what-changed` on a development database. Commit the new folder in `prisma/migrations/`. On the server, `npm run db:migrate` applies it.
- **Changes that must not clash** (orders, stock, bookings, payments, accounts) run one at a time inside a database transaction. If any check fails, nothing is saved. This stays correct even with several copies of the app running.
- **Back up the database every day**, for example with `pg_dump`, or turn on daily backups at your database host. It holds all orders, customers and photos.
- `prisma/products.json` is only the starting product list for `npm run db:seed`. The live prices and stock are in the database, so a deploy never overwrites them.
- `data/` is the old file storage. Git ignores it, and the app no longer reads it.

## Hosting

The site needs a Node.js host and a PostgreSQL database. A VPS can run both, or you can use a hosted database such as Neon, Supabase or your host's own PostgreSQL. Set `DATABASE_URL` on the host. If the database host gives you a connection-pooling address, use it for `DATABASE_URL`.

Login limits and form limits are kept in the app's memory. With one server they work as expected. With serverless hosting such as Vercel, each copy of the app keeps its own count, so those limits become weaker.

## Code

| Path | Purpose |
|---|---|
| `lib/db.js` | Rules for orders, stock, bookings, payments and content, saved with Prisma |
| `lib/prisma.js` | The shared database connection |
| `prisma/schema.prisma`, `prisma/migrations/` | Database tables and their history |
| `prisma/seed.mjs`, `prisma/products.json` | Starting products, services and questions |
| `lib/workflow.js` | Statuses and order totals |
| `app/billiards.css` | All billiards animations, with a still version for people who turn motion off |
| `components/BilliardScene.js`, `TableStory.js`, `HeroTable.js` | Page scenes, 3D table and pool game |
| `lib/accounts.js` | Customer accounts, passwords and sessions |
| `lib/auth.js`, `lib/api.js` | Staff login, request limits and shared API code |
| `lib/seed.js` | Starting services and questions |
| `app/(site)`, `components/` | Public website |
| `app/admin`, `components/admin/` | Dashboard |

Every new admin page must use `adminPage()` from `lib/admin.js`, and every new admin API route must call `requireAdmin()`.

## Language, dark mode and passwords

- **English / Kinyarwanda:** the EN · RW switch in the header. Translations are in `lib/i18n-rw.js` (English text is the key; anything missing stays in English). The admin area stays in English.
- **Light / dark mode:** the sun/moon button in the header and in the admin sidebar. Both choices are remembered in cookies.
- **Forgotten passwords:** customers use *Forgot your password?* on the login page. If `SMTP_*` is set in `.env` the reset link is emailed; otherwise the customer appears in Admin → Customers as *Wants a new password*, and staff create a one-time link (valid 24 hours) and send it on WhatsApp.
