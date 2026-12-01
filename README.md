# Great Moyi Billiards: website and admin

Online shop, service bookings and staff dashboard for THE GREAT MOYI BILLIARDS LTD.
Built with Next.js 15 and React 19. 

**Colours:** only `#101820` (primary) and `#E5B80B` (secondary), plus white, black shadows and tints mixed from them. They are set at the top of `app/globals.css`, and in `lib/site.js` for the pool table game. Please do not add others. Only the logo and uploaded photos have their own colours.

**Logo:** `public/logo.webp` (website) and `public/logo.png` have a transparent background, so place them on the primary colour. The browser icon and sharing image are in `app/`.

## Run it

```bash
npm install
cp .env.example .env   # only if you do not have a .env yet, then edit it
npm run dev            # http://localhost:3000
```

For production: `npm run build && npm start`

## Logging in

Everyone uses the **Log in** button at the top of the website.

- **Staff** use `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` and go to the dashboard. `/admin` also has its own login form. Changing either value, then restarting the app, logs out all staff.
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

## Data and hosting

Everything is stored in `data/` as JSON files, and uploaded photos are in `data/uploads/`.
To store it somewhere else, set `DATA_DIR` and copy the current `data/` folder there first, because it holds the product list.

- **Back up the data folder every day.** It holds all orders, bookings and customers.
- Use one server with a permanent disk (a VPS, or a host with a disk), and run **one** copy of the app. Do not use PM2 cluster mode.
- It will not work on Vercel or other serverless hosts unless you move to a database and online photo storage.
- Git ignores customer data and uploads. `data/products.json` is in Git, but the live site also changes it, so use a `DATA_DIR` outside the project on the server. Otherwise a deploy could overwrite live prices and stock.

## Code

| Path | Purpose |
|---|---|
| `lib/db.js` | Rules for orders, stock, bookings, payments and content |
| `lib/store.js` | Reads and writes the JSON files |
| `lib/workflow.js` | Statuses and order totals |
| `app/billiards.css` | All billiards animations, with a still version for people who turn motion off |
| `components/BilliardScene.js`, `TableStory.js`, `HeroTable.js` | Page scenes, 3D table and pool game |
| `lib/accounts.js` | Customer accounts, passwords and sessions |
| `lib/auth.js`, `lib/api.js` | Staff login, request limits and shared API code |
| `lib/seed.js` | Starting services and questions |
| `app/(site)`, `components/` | Public website |
| `app/admin`, `components/admin/` | Dashboard |

Every new admin page must use `adminPage()` from `lib/admin.js`, and every new admin API route must call `requireAdmin()`.
