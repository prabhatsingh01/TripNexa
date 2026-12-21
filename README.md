# Tripnexa – Travel & Tourism Website

**Your Next Journey Starts Here.**

A full travel agency website with a public site, an enquiry and booking workflow, Razorpay online payments (booking advance) and an admin dashboard that controls every piece of content.

| Part | Stack |
| --- | --- |
| Frontend (`client/`) | React 19, Vite, Tailwind CSS v4, React Router, Framer Motion, Lucide icons |
| Backend (`server/`) | Node.js, Express 5, PostgreSQL (`pg`), JWT auth, bcrypt, Nodemailer, Razorpay, Helmet, rate limiting |

---

## Features

**Public website** (fully responsive, mobile-first)
- Home: hero with search (destination, date, travellers, budget), popular destinations, featured packages with filters (domestic/international, adventure/family/honeymoon/group, budget, duration), why choose us, travel experiences, testimonials (demo reviews are labelled), newsletter, footer with policies.
- Destinations list and detail pages, Domestic and International trip pages.
- Package detail: gallery, itinerary accordion, hotels, meals, transport, inclusions/exclusions, FAQs, reviews, booking form, sticky **Book Now** bar on mobile and sticky booking card on desktop.
- Pay a booking advance online with Razorpay (amount is always calculated on the server).
- Custom Trip Planner, About, Contact (form + Google Map), Privacy, Terms, Cancellation & Refund.
- Floating WhatsApp button, success messages with "Continue on WhatsApp".
- SEO: per-page titles and meta descriptions, Open Graph tags, schema.org data, `sitemap.xml`, `robots.txt`, lazy-loaded responsive images.

**Admin dashboard** (`/admin`)
- Dashboard stats: enquiries, new, confirmed, follow-ups, payments, monthly chart, recent enquiries.
- Enquiries: search, filter by type/status, change status (New, Contacted, Follow-up Required, Confirmed, Cancelled), internal notes, one-tap WhatsApp/email/call, delete.
- Packages: create, edit, duplicate, show/hide, feature, delete; itinerary, hotels, FAQs, gallery, pricing.
- Destinations, Testimonials, Banners (hero image and promo banner): full create/edit/delete.
- Media library: upload and reuse images.
- Website settings: brand, homepage texts and stats, About page, contact details, WhatsApp number, map location, social links, payment on/off, SEO defaults, policy pages. Changes go live immediately.
- Payments: list, totals, status filter, mark refunded.
- Newsletter subscribers with CSV export.
- Account: change name, email and password; forgot/reset password by email.

---

## 1. Requirements

- Node.js 20 or newer
- A PostgreSQL database (local PostgreSQL, or a hosted one such as Neon, Supabase, Render or Railway)

## 2. Install

```bash
npm run install:all
```

This installs the root helper, `server/` and `client/` dependencies.

## 3. Configure the server

Copy the example file and fill it in:

```bash
cp server/.env.example server/.env
```

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. For hosted databases add `?sslmode=require`. |
| `DATABASE_SSL` | `true` for hosted databases that need SSL. |
| `JWT_SECRET` | Long random string (32+ characters). Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin account, created by the seed script. Change the password after first login. |
| `CLIENT_URL` | Website address(es) allowed to call the API (comma-separated). Local: `http://localhost:5173` |
| `SITE_URL` | Public website address, used in the sitemap and emails. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Email sending. For Gmail use an App Password. If SMTP is empty, emails are printed to the server console instead. |
| `ADMIN_NOTIFY_EMAIL` | Where new enquiry alerts go. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay API keys. Use **test keys** (`rzp_test_…`) until you go live. Leave empty to turn online payments off. |
| `RAZORPAY_WEBHOOK_SECRET` | Optional. Secret of the Razorpay webhook (see below). |
| `BOOKING_ADVANCE_PERCENT` | Share of the package price collected online (default 20). |

Optional client settings live in `client/.env` (see `client/.env.example`): `VITE_API_URL` when the API is on a different domain, and `VITE_GOOGLE_MAPS_API_KEY`.

> Secrets stay in `server/.env` only. The browser receives just the public Razorpay key id. Never commit `.env` files (they are in `.gitignore`).

## 4. Create tables and sample data

```bash
npm run seed
```

This creates the tables, then adds 17 destinations, 19 packages, demo testimonials (clearly marked as demo), banners, default website settings and the admin account from `.env`. It is safe to run again; it skips content that already exists. To replace the sample content (keeps enquiries, payments, subscribers and admins): `npm --prefix server run seed -- --force`.

Other helpers:

```bash
npm --prefix server run migrate        # create/update tables only
npm --prefix server run create-admin   # create or reset an admin from ADMIN_* in .env
```

## 5. Run locally

```bash
npm run dev
```

- Website: http://localhost:5173
- Admin: http://localhost:5173/admin (log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `server/.env`)
- API: http://localhost:5000/api/health

## 6. Razorpay payments

1. Create a Razorpay account and open **Account & Settings → API Keys** in **Test mode**. Generate a key pair.
2. Put the key id and secret in `server/.env` and restart the server.
3. On any package page choose **Pay advance**, then use Razorpay's test card or UPI details from the Razorpay docs.
4. Payments appear in **Admin → Payments**, and a "payment received" note is added to the linked enquiry so your team can confirm the booking.
5. Optional webhook (recommended in production): in Razorpay add a webhook to `https://YOUR-API-DOMAIN/api/payments/webhook` with events `payment.captured` and `payment.failed`, and put its secret in `RAZORPAY_WEBHOOK_SECRET`.
6. To go live, complete Razorpay KYC and swap in the live keys. Refunds are issued from the Razorpay dashboard; then use **Mark refunded** in the admin.

Admins can switch online payment on or off in **Website settings → Payments**.

## 7. Deploy

### Option A: Vercel (website and API together, recommended)

The repo is ready for Vercel services: `vercel.json` defines a `client` service (Vite, public at `/`) and a `server` service (Express, `server/src/app.js`, public at `/api`, `/uploads`, `/sitemap.xml`, `/robots.txt`).

1. Push the repo to GitHub and import it in Vercel. Leave **Root Directory** as the repo root; the build settings come from `vercel.json`.
2. Add the environment variables from `server/.env` (not `ADMIN_PASSWORD`), plus `NODE_ENV=production`, a new `JWT_SECRET`, and `CLIENT_URL` / `SITE_URL` set to your Vercel address.
3. In the project's **Storage** tab create a **Blob** store and connect it. This adds `BLOB_READ_WRITE_TOKEN`, so images uploaded in the admin are stored in Vercel Blob (Vercel's own disk is read-only).
4. Redeploy. Use a hosted PostgreSQL database such as Neon (run `npm run seed` once from your computer against it).

### Option B: one Node server (Render, Railway, VPS)

- Build command: `npm run install:all && npm run build`
- Start command: `npm start`
- Environment: everything from `server/.env`, plus `NODE_ENV=production`. Set `CLIENT_URL` and `SITE_URL` to your domain.
- In production the Express server also serves the built website from `client/dist`.
- Uploaded images are stored in `server/uploads/`; attach a persistent disk to that folder.

## 8. Security notes

- Passwords hashed with bcrypt; admin sessions use signed JWTs that are invalidated when the password changes.
- Every form is validated in the browser and again on the server; text is sanitised and SQL uses parameterised queries.
- Helmet security headers with a content security policy, CORS restricted to `CLIENT_URL`, rate limits on the API, forms and login.
- Payment amounts are computed on the server and Razorpay signatures are verified with HMAC.
- Uploads accept only real JPG/PNG/WebP/AVIF images up to 4 MB.
- Business contact details are not hardcoded: edit them in **Admin → Website settings**.
- The site does not promise visas. Visa notes say requirements change and must be checked with the embassy.

## 9. Before going live checklist

- [ ] Change the admin password (Admin → My account) and use a strong `JWT_SECRET`.
- [ ] Enter your real phone, WhatsApp, email, address and social links in Website settings.
- [ ] Replace demo testimonials with genuine reviews (or untick "demo").
- [ ] Review the policy pages text with your legal adviser.
- [ ] Review package prices, inclusions and images.
- [ ] Switch Razorpay to live keys and set up the webhook.
- [ ] Set `SITE_URL` so the sitemap and emails use your domain, and submit `/sitemap.xml` to Google Search Console.

## Project structure

```
client/                 React website and admin
  src/pages/            public pages
  src/pages/admin/      admin screens
  src/components/       shared UI
server/                 Express API
  src/db/               schema.sql, migrate, seed and sample data
  src/controllers/      route handlers
  src/routes/           API routes
  src/services/         email, settings
  uploads/              admin uploaded images
```
