<div align="center">

# Computer Hardware Store

**A Persian-first, right-to-left computer hardware commerce platform built for Iranian shoppers.**

A Persian-first Next.js and Express hardware storefront with PostgreSQL/Prisma persistence, Redis-backed sessions and rate limits, Cloudinary media, admin-managed technical categories, whole-Toman pricing, Zarinpal checkout, inventory safeguards, and order tracking.

<p>
  <a href="https://github.com/ItsWanheda/mern-ecommerce/actions/workflows/feature-validation.yml"><img src="https://github.com/ItsWanheda/mern-ecommerce/actions/workflows/feature-validation.yml/badge.svg?branch=feat%2Fcomputer-hardware-store" alt="Feature branch validation" /></a>
  <a href="https://github.com/ItsWanheda/mern-ecommerce/blob/master/LICENSE"><img src="https://img.shields.io/badge/License-GPL--2.0-68745f?style=flat-square" alt="GNU GPL v2.0" /></a>
  <img src="https://img.shields.io/badge/Currency-IRT%20%7C%20Toman-16803c?style=flat-square" alt="IRT Toman only" />
  <img src="https://img.shields.io/badge/Payments-Zarinpal-4e7b59?style=flat-square" alt="Zarinpal only" />
</p>
<p>
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=react&logoColor=white" alt="Next.js App Router" />
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js and Express" />
  <img src="https://img.shields.io/badge/PostgreSQL-Prisma-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL and Prisma" />
  <img src="https://img.shields.io/badge/Redis-ioredis-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/Persian-fa--IR%20%7C%20RTL-68745f?style=flat-square" alt="Persian right-to-left interface" />
</p>

[Features](#-features) · [Architecture](#-architecture) · [Setup](#-getting-started) · [Environment](#-environment-variables) · [API](#-api-reference) · [Deployment](#-deployment) · [Testing](#-testing-and-migrations)

</div>

## ✨ Features

### 🛒 Persian storefront
- Persian-first right-to-left (RTL) layout, navigation, product discovery, and category browsing.
- Responsive home, shop, category, product-detail, cart, wishlist, account, and order-history experiences.
- Customer profile editing and saved delivery-address management, including a direct **«پروفایل و نشانی‌ها»** link in the mobile hamburger menu.
- Admin-managed category trees with inherited technical attributes, configurable product specifications, category-specific filters, stock availability, recommendations, coupons, campaigns, and newsletter subscription management.
- Toman-only price formatting with whole-Toman validation.
- Light, dark, and system appearance preferences with persistence; the administrator workspace retains its separate appearance.

### 💳 Checkout and inventory
- **Zarinpal is the only payment provider.**
- **IRT (Toman) is the only storefront and order currency.**
- Server-side price, coupon, shipping, and inventory checks before initiating checkout.
- Inventory reservation, safe release, idempotent paid-order finalization, and scheduled recovery of uncertain payment results.
- Checkout rejects unknown or missing stock quantities; null stock is not interpreted as unlimited inventory.
- Payment status verification is performed server-side; the browser redirect alone is not treated as proof of payment.

### 🚚 Orders and fulfillment
- Iranian delivery-address validation and an address snapshot stored with each new order.
- Customer order history and shipment events.
- Admin shipment queue with guarded status transitions and carrier/tracking-code requirements.
- Product, category, campaign, coupon, customer, and fulfillment management, plus inventory alerts, service requests, analytics, and an administrative audit log.
- An operational dashboard for payment, shipment, database, and Redis signals.

### 🔐 Security and reliability
- HTTP-only authentication cookies and role-protected administrative routes.
- Explicit security headers, exact-origin CORS allowlisting, origin/Fetch Metadata checks, and API rate limits.
- Strong password creation and reset policy, including common-pattern rejection and bcrypt input-length protection.
- Category and campaign Base64 uploads are validated and stored as HTTPS Cloudinary URLs.
- Persian/Arabic character and digit normalization for product search.
- Lazy-loaded frontend routes and admin sections to reduce initial JavaScript work.

## 🧭 Architecture

The frontend communicates with an Express API. PostgreSQL stores users, sessions, products, categories, carts, orders, campaigns, coupons, shipping settings, reviews, support cases, and audit events through Prisma. Flexible product, cart, order-line, address, and event snapshots use JSONB. Redis supports refresh-token storage, caching, and distributed rate limiting; Cloudinary stores product imagery. Checkout and payment verification use Zarinpal.

```mermaid
flowchart TD
    Customer[Customer / Admin] --> Web[Next.js App Router + React RTL storefront]
    Web --> State[Zustand stores]
    State --> Client[Axios API client]
    Client --> API[Express API]
    API --> Auth[JWT cookie authentication]
    API --> DB[(PostgreSQL + Prisma)]
    API --> Redis[(Redis)]
    API --> Media[Cloudinary]
    API --> Checkout[Zarinpal checkout and verification]
    Checkout --> Orders[IRT order records]
    DB --> Orders
```

### Payment flow

1. The authenticated customer submits cart contents and a validated delivery address.
2. The backend reloads product prices, validates whole-Toman amounts, checks the coupon and shipping configuration, and reserves tracked inventory atomically.
3. The backend creates a pending IRT order and requests checkout from Zarinpal.
4. The callback is verified with the provider from the backend. Ambiguous provider/network results remain pending for reconciliation rather than releasing stock prematurely.
5. Successful payment finalizes the order idempotently. The reconciliation job retries incomplete or uncertain states.

## 🧰 Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | Next.js App Router, React, Tailwind CSS |
| Routing and state | Next.js App Router, client navigation adapter for shared UI components, Zustand |
| Components and feedback | Lucide React, Framer Motion, React Hot Toast |
| API | Node.js, Express |
| Database | PostgreSQL 16+, Prisma ORM |
| Session and rate-limit support | Redis, ioredis |
| Product imagery | Cloudinary |
| Payment | Zarinpal |
| Hosting options | Vercel or self-managed Node.js/static hosting |

## 🗂️ Project structure

The repository is a two-application monorepo. The frontend and backend each have their own package manifest and lockfile; the root package provides convenience scripts.

```text
mern-ecommerce/
├── backend/
│   ├── api/                 # Express serverless entry point
│   ├── controllers/
│   ├── lib/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── scripts/             # Database migrations and operational scripts
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── app/                 # Next.js App Router pages and layouts
│   ├── api/                 # Vercel robots.txt and XML sitemap functions
│   ├── lib/                 # Next.js metadata and SEO server helpers
│   ├── public/              # Next.js public assets
│   ├── src/
│   │   ├── components/
│   │   ├── store-pages/
│   │   ├── stores/
│   │   └── lib/
│   ├── tests/
│   ├── next.config.js
│   ├── package.json
│   ├── package-lock.json
│   └── vercel.json
├── .github/
├── docs/
└── package.json             # Root development/build command runner
```

## 🚀 Getting started

### Prerequisites

- Node.js 20 or newer and npm.
- PostgreSQL 16 or newer. Checkout, coupon reservation, and inventory changes use database transactions.
- Redis for refresh-token storage and distributed rate limiting.
- Cloudinary credentials for product image uploads.
- A Zarinpal merchant configuration; keep sandbox mode enabled while validating checkout.

### 1. Install dependencies

Run from the repository root to install each application independently:

```bash
npm install --prefix backend
npm ci --prefix frontend
```

### 2. Configure environment variables

Create `backend/.env` for the Express API values below. The Next.js app has its own `frontend/.env.local` file; the same-origin `/api` path is the default, and `NEXT_PUBLIC_API_URL` is only needed when the API is hosted on a separate origin.

```dotenv
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/mern_ecommerce?schema=public
REDIS_URL=redis://127.0.0.1:6379
ACCESS_TOKEN_SECRET=replace_with_a_long_random_secret
REFRESH_TOKEN_SECRET=replace_with_a_different_long_random_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
ZARINPAL_MERCHANT_ID=your_merchant_id
ZARINPAL_SANDBOX=true
IRT_CATALOG_PRICES_CONFIRMED=false
API_URL=http://localhost:5000
CLIENT_URL=http://localhost:3000
DEFAULT_SHIPPING_FEE=0
FREE_SHIPPING_THRESHOLD=0
CRON_SECRET=replace_with_a_long_random_secret
```

For a separate frontend/API deployment, add this public Next.js build variable to `frontend/.env.local` (or use the other documented values in `frontend/.env.example`):

```dotenv
NEXT_PUBLIC_API_URL=https://your-api.example/api
```

Public storefront configuration may use `NEXT_PUBLIC_*` variables. Never put backend credentials, database/Redis URLs, JWT secrets, Cloudinary secrets, or payment secrets in a public variable. The Next.js application reads `NEXT_PUBLIC_*` settings directly. The previous Vite-specific environment aliases are no longer used by this branch.

### 3. Verify the catalogue before checkout

The backend intentionally rejects checkout until `IRT_CATALOG_PRICES_CONFIRMED=true`. First audit and update every sellable product price, shipping fee, and free-shipping threshold to approved whole-Toman values. Do not simply change currency labels or apply an assumed conversion rate to existing catalogue values.

### 4. Start development servers

Terminal 1 — API:

```bash
npm run dev
```

Terminal 2 — Next.js storefront:

```bash
npm run dev:frontend
```

Open [http://localhost:3000](http://localhost:3000). Next.js is the only frontend development/build runtime. The API health endpoint is [http://localhost:5000/api/health](http://localhost:5000/api/health); it confirms the application process responds, not that every dependency is healthy.

## 🔑 Environment variables

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime environment; set to `production` on production deployments. |
| `PORT` | Local/backend listener port. |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma. |
| `REDIS_URL` | Redis connection string. The older `UPSTASH_REDIS_URL` is accepted for compatibility. |
| `ACCESS_TOKEN_SECRET` | Signing secret for short-lived access cookies. |
| `REFRESH_TOKEN_SECRET` | Separate signing secret for refresh cookies. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Product media configuration. |
| `ZARINPAL_MERCHANT_ID` | Merchant identifier configured by the payment provider. |
| `ZARINPAL_SANDBOX` | Keep `true` during integration testing; disable only after live readiness checks. |
| `IRT_CATALOG_PRICES_CONFIRMED` | Must remain `false` until catalog/shipping prices have been verified in Toman. |
| `API_URL` | Public backend origin used to construct the payment callback. |
| `CLIENT_URL` | Exact storefront origin used for redirects and origin allowlisting. |
| `CORS_ALLOWED_ORIGINS` | Optional comma-separated list of additional exact frontend origins. |
| `DEFAULT_SHIPPING_FEE`, `FREE_SHIPPING_THRESHOLD` | Whole-Toman shipping settings. |
| `CRON_SECRET` | Long random secret authorizing payment reconciliation. |
| `NEXT_PUBLIC_API_URL` | Optional public Next.js build variable for a separately hosted API. Never use it for secrets. |
| `NEXT_PUBLIC_PUBLIC_SITE_URL` | Verified public storefront origin used for Next.js canonical metadata. |
| `NEXT_PUBLIC_STORE_INSTAGRAM_URL`, `NEXT_PUBLIC_STORE_TELEGRAM_URL`, `NEXT_PUBLIC_STORE_X_URL` | Optional public profile links shown as social icons in the footer. Use the store's real HTTPS profile URLs. |
| `NEXT_PUBLIC_ENAMAD_SEAL_IMAGE_URL` | Public image/embed URL for the eNAMAD seal issued to this specific store. |
| `NEXT_PUBLIC_ENAMAD_SEAL_LINK_URL` | Official eNAMAD verification link issued for this store. Do not substitute a generic eNAMAD homepage URL. |

The Next.js storefront reads the public variables above at build time. The social icons remain inactive until real profile URLs are configured. Until the shop's own eNAMAD seal image and verification URL are configured, the footer labels the displayed generic mark as unverified; a generic logo is not evidence that this store has an active trust seal. Update the frontend environment and redeploy after changing these values.

## 🧱 Data and currency rules

- New order records use `currency: "IRT"` and `paymentProvider: "zarinpal"`.
- Product and shipping prices must be whole-Toman numeric values.
- The gateway amount is supplied in Rial, so the backend converts the verified Toman amount to Rial at the payment boundary.
- The frontend has no alternate currency selection or formatting path.
- Records that do not contain explicit IRT/Zarinpal metadata are not included in the active order history. This branch provisions a fresh PostgreSQL schema and does not import MongoDB demo data or historical orders. Do not use a production database containing data that must be retained as the initial target.

Apply the committed Prisma migration to a new, empty PostgreSQL database with `npm run db:migrate:deploy --prefix backend`. No MongoDB collection data is copied. Create the initial administrator separately with the one-time guarded bootstrap command after migration. Schedule `npm run db:sessions:cleanup --prefix backend` to remove expired session records.

## 🌐 API reference

All routes are prefixed with `/api`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Process health probe. |
| `GET` | `/ready` | Public | Database readiness probe. |
| `POST` | `/auth/signup` | Public | Create a customer account. |
| `POST` | `/auth/login` | Public | Authenticate and set cookies. |
| `POST` | `/auth/logout` | Session | Clear authentication cookies. |
| `POST` | `/auth/refresh-token` | Session | Refresh the access session. |
| `GET` | `/auth/profile` | Authenticated | Read the current user profile and saved addresses. |
| `PATCH` | `/auth/profile` | Authenticated | Update profile information. |
| `PATCH` | `/auth/profile/default-address` | Authenticated | Save/update the legacy default delivery address. |
| `POST` | `/auth/profile/addresses` | Authenticated | Add a saved delivery address. |
| `PATCH` | `/auth/profile/addresses/:addressId` | Authenticated | Edit a saved delivery address. |
| `PATCH` | `/auth/profile/addresses/:addressId/default` | Authenticated | Make a saved address the default. |
| `DELETE` | `/auth/profile/addresses/:addressId` | Authenticated | Delete a saved delivery address. |
| `GET` | `/products` | Admin | List products for management. |
| `GET` | `/products/featured` | Public | List featured products. |
| `GET` | `/products/category/:category` | Public | Browse a product category. |
| `POST` | `/cart` | Authenticated | Add a product/variant to the cart. |
| `PUT` | `/cart/:id` | Authenticated | Update a cart line quantity. |
| `DELETE` | `/cart` | Authenticated | Remove cart lines or empty the cart. |
| `GET` | `/payments/provider` | Public | Read the active payment configuration. |
| `POST` | `/payments/create-checkout` | Authenticated | Validate cart and start checkout. |
| `GET` | `/payments/zarinpal/verify` | Provider callback | Verify payment result. |
| `GET` | `/payments/zarinpal/order/:orderId` | Authenticated | Read owned order payment status. |
| `GET` | `/payments/reconcile-pending` | Scheduler secret | Recover uncertain payment/order state. |
| `GET` | `/orders/mine` | Authenticated | List active IRT orders and tracking. |
| `GET` | `/orders/admin` | Admin | List paid orders for fulfillment. |
| `PATCH` | `/orders/:id/shipment` | Admin | Update shipment state and tracking. |
| `GET` | `/admin/audit-logs` | Admin | Review administrator actions. |
| `GET` | `/admin/operations` | Admin | Read operational snapshot metrics. |

The complete route definitions and request validation are in `backend/routes/` and `backend/controllers/`.

## 🚢 Deployment

### Before production

1. After merge, set the frontend Vercel project's Root Directory to `frontend` and Output Directory to `dist`; keep the backend project rooted at `backend`. These shared project settings are intentionally not changed on the feature branch while `master` uses the old layout.
3. Back up the database and verify you can restore it.
3. Update product prices, shipping settings, and thresholds to approved whole-Toman amounts.
4. Apply the Prisma migration to a fresh PostgreSQL database with `npm run db:migrate:deploy --prefix backend` after verifying `DATABASE_URL`.
5. Configure production secrets in the host's secret manager; do not store secrets in Git.
6. Set exact `CLIENT_URL` and `CORS_ALLOWED_ORIGINS` values. Avoid wildcard credentialed CORS.
7. Use HTTPS and configure the trusted reverse proxy to forward the original scheme.
8. Keep PostgreSQL on a private network, size its connection pool for the API deployment, and test transactional inventory recovery.
9. Validate Zarinpal sandbox request, redirect, callback, failed request, timeout, duplicate callback, and reconciliation flows.
10. Configure the reconciliation scheduler and alert on repeated failures.
11. Enable `IRT_CATALOG_PRICES_CONFIRMED=true` only after catalogue verification.

### Payment reconciliation

The callback may be delayed or the provider/network response may be ambiguous. Production reconciliation must run about every five minutes using `GET /api/payments/reconcile-pending` with the `Authorization: Bearer <CRON_SECRET>` header. The repository includes `.github/workflows/reconcile-payments.yml`; configure the repository Actions secrets `PAYMENTS_API_URL` (public API origin without `/api`) and `CRON_SECRET` (same value as the backend secret). Vercel Cron is intentionally not configured in `backend/vercel.json` because Hobby plans do not support the required interval. Self-hosted deployments can use `backend/scripts/reconcile-pending-payments.mjs` and the Linux cron example in [Persian commerce setup](docs/PERSIAN_COMMERCE_SETUP.md). Configure only one routine scheduler.

## 🧪 Testing and migrations

Build and test from the repository root:

```bash
npm run build
npm test
npm test --prefix backend
```

The backend suite covers IRT/Zarinpal policy, Persian search normalization, security headers/origin checks, and inventory reservation/recovery. PostgreSQL integration tests run when `RUN_POSTGRES_INTEGRATION_TESTS=true` and `DATABASE_URL` points to a dedicated disposable test database. The CI workflow starts PostgreSQL 16, applies Prisma migrations, then runs these tests. Never point integration tests at production.

For a fresh database, the backend computes normalized search text and effective prices when products are created or updated. A bulk catalogue import must populate these derived fields before the products are exposed to search or price filtering; this branch does not ship a bulk-import command.

No existing MongoDB order collection is imported by this branch. Historical financial records must be handled under a separate, explicitly approved data-migration and reconciliation project.

## 🔒 Security notes

- Use unique, randomly generated authentication and scheduler secrets.
- Keep PostgreSQL and Redis private and restrict network access.
- Never expose Cloudinary/payment credentials through frontend build variables.
- Run production behind HTTPS; configure the reverse proxy and cookie behavior deliberately.
- Treat build/test results and live environment verification as separate release checks.

---

<div align="center">

**Made for a Persian-first shopping experience.**

[Project](https://github.com/ItsWanheda/mern-ecommerce) · [Setup guide](docs/PERSIAN_COMMERCE_SETUP.md) · [License](LICENSE)

<sub>Built with React, Node.js, Express, PostgreSQL, Prisma, and Redis.</sub>

</div>
