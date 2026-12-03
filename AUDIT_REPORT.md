# RADO-FASHION — Performance & Route Protection Audit

**Audit date:** 28 November 2026  
**Project:** `/home/sigma/Desktop/project`  
**Status:** Audit completed. All three phases were approved and implemented on 28 November 2026.

---

## সারসংক্ষেপ (Bengali summary)

- **Private route protection:** আলাদা `middleware.ts` বা `proxy.ts` **নেই**। তবে admin page এবং admin API routes-গুলো নিজে নিজে session + admin role check করে। বর্তমানে সরাসরি bypass পাওয়া যায়নি।
- **মূল performance সমস্যা:** হোমপেজের hero image প্রায় **1.6 MB PNG**, mobile-এ **1.2 MB PNG**; প্রতি request-এ `ALTER TABLE` চালানো হচ্ছে; public page-গুলো `force-dynamic`; Next image optimization বন্ধ; product page-এ একই product দুইবার query হচ্ছে।
- **Bundle size:** root JS প্রায় **132 KB gzip**; home page-এ যোগ হয় প্রায় **38 KB gzip**; admin-এ যোগ হয় প্রায় **54 KB gzip**।
- **প্রস্তাব:** প্রথমে image optimisation + runtime DDL সরানো + caching — এতে সবচেয়ে বেশি Improvement পাওয়া যাবে। বিস্তারিত নিচে।

---

## 1. Private route protection audit

### Middleware / proxy status

| Check | Result |
|---|---|
| `middleware.ts` | ❌ Not present |
| `proxy.ts` (Next.js 16 replacement for middleware) | ❌ Not present |
| `.next/server/middleware-manifest.json` | Empty (`"middleware": {}`) |

**Conclusion:** There is **no centralized middleware/proxy protection**. Protection is implemented inside each page/API route.

### Route-by-route protection matrix

| Route | Type | Protection | Verdict |
|---|---|---|---|
| `/admin` | Page | `auth.api.getSession()` + `session.user.role === 'admin'` redirect | ✅ Protected |
| `/admin/orders/[orderNumber]` | Page | Session + admin role + `"userId" = session.user.id` query scope | ✅ Protected |
| `/api/admin/orders` | PATCH API | `getAdminSession()` + `"userId"` scope | ✅ Protected |
| `/api/admin/products` | POST / PATCH / DELETE API | `getAdminSession()` + `"userId"` scope | ✅ Protected |
| `/api/admin/products/upload` | POST API | `getAdminSession()` | ✅ Protected |
| `/api/admin/settings` | PUT API | `getAdminSession()` + `"userId"` upsert | ✅ Protected |
| `/api/admin/taxonomies` | GET / POST / PATCH / DELETE API | `getAdminSession()` + `user_id` scope | ✅ Protected |
| `/api/admin/reports/orders` | GET API | `getAdminSession()` + `"userId"` scope | ✅ Protected |
| `/api/admin/recover-password` | POST API | Setup token + origin check + rate limit | ✅ Public by design, protected by token/rate limit |
| `/api/admin/setup` | POST API | Setup token + rate limit + only before first user | ✅ Public by design, protected by token/rate limit |
| `/admin/setup` | Page | Redirects to sign-in if any user already exists | ✅ Safe |
| `/admin/sign-in` | Page | Public by design | ✅ Expected |
| `/admin/reset-password` | Page | Public by design; recovery API requires setup token | ✅ Expected |
| `/api/orders` | POST API | Public checkout; input validation + stock checks | ⚠️ Public by design, but **no rate limiting** |
| `/api/orders/track` | GET API | Requires order number + matching phone number | ⚠️ Public by design, but **no rate limiting** |

### Security findings

1. **No middleware/proxy layer** — acceptable today because every admin route checks the session, but it is fragile: a future admin route can accidentally ship without a guard.  
   **Recommendation:** add a lightweight `proxy.ts` for early cookie/session redirect as defense-in-depth, while keeping server-side role checks.

2. **Public order endpoints have no rate limiting** — `/api/orders` can be spammed to create fake orders and reduce stock; `/api/orders/track` can be used for order-number/phone probing.  
   **Recommendation:** add IP-based rate limits (the project already has `store_rate_limits`).

3. **Security headers are partially present** — `X-Content-Type-Options`, `Referrer-Policy`, HSTS, and Permissions-Policy exist.  
   **Missing:** Content-Security-Policy and frame protection (`X-Frame-Options` or CSP `frame-ancestors`). Lower priority.

4. **No direct authorization bypass found** in the current code.

---

## 2. Performance audit

### P0 — Critical / highest impact

#### P0-1. Very large hero images are served as PNG

Evidence:

| Asset | Size | Usage |
|---|---:|---|
| `public/images/international-holiday-banner.png` | **1.65 MB** | Desktop hero background |
| `public/images/international-holiday-mobile-banner.png` | **1.22 MB** | Mobile hero background |
| `public/images/rado-hero-background.png` | 1.38 MB | Appears unused |
| `public/images/rado-hero-model-cutout.png` | 1.06 MB | Only referenced in commented-out code |

`app/globals.css` uses these as CSS `background-image` (lines around 3199, 3444, 4214). CSS backgrounds bypass Next.js image optimisation, so the browser downloads the full PNG.

**Impact:** This is the most likely reason the homepage feels slow, especially on mobile. It directly hurts LCP and mobile data usage.

**Recommended fix:**
- Convert to WebP/AVIF at the actual display sizes (desktop + mobile variants).
- Use `image-set()` for responsive CSS backgrounds, or render the hero with `next/image` + `priority` + `sizes`.
- Delete unused 1.38 MB and 1.06 MB assets.
- Target: hero payload under ~150–250 KB per breakpoint.

---

#### P0-2. `ALTER TABLE` runs on every request

Evidence:

| File | Runtime DDL |
|---|---|
| `app/page.tsx` | `ALTER TABLE store_products ADD COLUMN IF NOT EXISTS sale_price ...` on every homepage request |
| `app/products/[sku]/page.tsx` | Same DDL on every product page request |
| `app/admin/page.tsx` | Same DDL on every admin request |
| `app/admin/orders/[orderNumber]/page.tsx` | `ALTER TABLE store_orders ...` on every order detail request |
| `app/api/orders/route.ts` | Multiple `ALTER TABLE` statements on every order |
| `app/api/admin/products/route.ts` | `ALTER TABLE store_products ...` on create/update |
| `app/api/admin/taxonomies/route.ts` | `CREATE TABLE IF NOT EXISTS` + 2 `INSERT ... SELECT` on every taxonomy request |

Even when `IF NOT EXISTS` means “no change”, PostgreSQL still takes table locks and adds latency. Under concurrent traffic this can create lock contention and make every page slower.

**Recommended fix:**
- Move all schema changes into `db/schema.sql` / a one-time migration.
- Remove runtime `ALTER TABLE` / `CREATE TABLE` / seed `INSERT` from request paths.
- Run migration once during deployment (`pnpm db:migrate` or a startup migration step).

---

#### P0-3. Next.js image optimisation is disabled

Evidence: `next.config.mjs` has `images.unoptimized: true`.

**Impact:** Every `<Image>` on product cards, product detail, cart, etc. serves the original file. Combined with uploaded 5 MB product photos, this can make product pages very slow.

**Recommended fix:**
- Enable image optimisation (`unoptimized: false`) and ensure `sharp` is available.
- Keep the existing `remotePatterns` for Vercel Blob.
- Alternatively, resize/convert uploads to WebP in `/api/admin/products/upload` and keep pre-optimised images.

---

### P1 — High impact

#### P1-1. Public pages are fully dynamic with no caching

Evidence: `export const dynamic = 'force-dynamic'` in `app/page.tsx` and `app/products/[sku]/page.tsx`.

**Impact:** Every homepage/product visit hits PostgreSQL. No CDN/ISR cache can help.

**Recommended fix:**
- Homepage: `export const revalidate = 30` or `60`; revalidate when admin saves products.
- Product page: cache by SKU with `revalidate` + `generateStaticParams` if catalogue is manageable.
- Keep `/admin` dynamic because it depends on the session.

---

#### P1-2. Product page queries the same product twice

Evidence: `generateMetadata()` and the page component both query the same product row in `app/products/[sku]/page.tsx`.

Also, the page runs the product query and `getStoreNavigation()` sequentially instead of in parallel.

**Impact:** Extra DB round trips on every product view.

**Recommended fix:**
- Wrap product lookup in React `cache()` and reuse it in metadata + page.
- Run product lookup and navigation lookup with `Promise.all`.

---

#### P1-3. Taxonomy endpoint runs writes on every Products-tab load

Evidence: `app/api/admin/taxonomies/route.ts` calls `ensureTable()` on every GET/POST/PATCH/DELETE. `ensureTable()` runs:
1. `CREATE TABLE IF NOT EXISTS`
2. `INSERT ... SELECT` for categories
3. `INSERT ... SELECT` for collections

**Impact:** Opening the Products tab is unnecessarily slow and generates write traffic.

**Recommended fix:**
- Move table creation/seeding to migration.
- Cache taxonomy lists briefly or fetch them once in the admin page.

---

#### P1-4. Admin dashboard is one large client bundle

Evidence: `components/admin-dashboard.tsx` is ~44 KB source and contains every tab (Overview, Orders, Products, Collections, Categories, Marketing, Settings). All tab code is shipped to the browser on first admin load.

**Impact:** Admin initial JS is heavier than necessary; tabs are not code-split.

**Recommended fix:**
- Split tabs into separate components and lazy-load with `next/dynamic`.
- Or move major tabs to nested routes (`/admin/orders`, `/admin/products`, etc.) so each route ships only its own code.

---

#### P1-5. Admin loads all products and recent orders on every visit

Evidence: `app/admin/page.tsx` runs 5 queries after auth, including all products for the store and the latest 20 orders.

**Impact:** Admin load time grows with catalogue size. The client also renders all products in one table.

**Recommended fix:**
- Paginate products and orders server-side.
- Load only the active tab's data (especially once tabs become routes).

---

### P2 — Medium / lower impact

#### P2-1. Missing composite database indexes

Current indexes:

- `store_products ("userId", status)`
- `store_products (sku)`
- `store_orders ("userId")`
- `store_orders (order_number)`

Likely useful additions:

```sql
CREATE INDEX IF NOT EXISTS store_orders_user_created_idx
  ON store_orders ("userId", created_at DESC);

CREATE INDEX IF NOT EXISTS store_products_user_status_created_idx
  ON store_products ("userId", status, created_at DESC);
```

**Impact:** Small today, but will matter as orders/products grow.

---

#### P2-2. Connection pool size is low

Evidence: `lib/db.ts` uses `max: 5`.

**Impact:** Under concurrent admin/store traffic, requests may queue for a DB connection. Needs load testing before changing; serverless platforms also limit connections.

**Recommendation:** measure under realistic load, then tune (or use a pooler such as PgBouncer/Neon pooler).

---

#### P2-3. Unused code/assets

- `components/product-purchase.tsx` is not imported anywhere.
- `components/ui/button.tsx` appears unused.
- `public/images/rado-hero-background.png` and `public/images/rado-hero-model-cutout.png` appear unused.

**Impact:** Small, but removing dead code/assets keeps builds and deployments cleaner.

---

### Measured bundle/assets (production build)

| Item | Raw | Gzip |
|---|---:|---:|
| Root JS (all routes) | 444 KB | **132 KB** |
| Home page additional JS | 110 KB | **38 KB** |
| Admin page additional JS | 156 KB | **54 KB** |
| Product page additional JS | 93 KB | **33 KB** |
| Main CSS | 109 KB | **21 KB** |
| Hero desktop PNG | **1.65 MB** | — |
| Hero mobile PNG | **1.22 MB** | — |

The JS/CSS sizes are acceptable. The **images and server-side DB/DDL work are the main bottlenecks**, not the JavaScript bundle.

---

## 3. What is already good

- No webfont download (system Arial/Georgia stack).
- Product cards use `next/image` with `sizes` and `priority` on the first cards.
- Cart state is persisted in `localStorage`; no server round trip for cart updates.
- Route-level loading UI exists (`app/loading.tsx`, `app/admin/loading.tsx`).
- Security headers for MIME sniffing, referrer policy, HSTS, and permissions are present.
- Admin APIs consistently scope queries by `session.user.id`.
- Order creation now has client + server idempotency protection against duplicate submissions.

---

## 4. Proposed fix plan (after approval)

### Phase 1 — Quick wins (biggest impact, low risk)

1. Replace hero PNGs with optimised WebP/AVIF + responsive variants.
2. Remove unused large public images.
3. Enable Next image optimisation (or optimise uploads).
4. Move runtime `ALTER TABLE` / `CREATE TABLE` out of request paths into migrations.
5. Remove `ensureTable()` write work from taxonomy GET requests.

**Expected result:** Much faster first load and lower TTFB across the site.

### Phase 2 — Caching and query cleanup

6. Add ISR/revalidation for homepage and product pages.
7. Deduplicate product lookup with React `cache()`; parallelise queries.
8. Add rate limiting to `/api/orders` and `/api/orders/track`.

**Expected result:** Fewer DB hits, faster repeat visits, better resilience.

### Phase 3 — Admin performance and hardening

9. Split admin tabs into lazy-loaded components or nested routes.
10. Paginate admin products/orders.
11. Add composite indexes.
12. Add `proxy.ts` as defense-in-depth for admin route redirects (keep server-side role checks).
13. Add CSP / frame protection headers.

---

## 5. Approval checklist

Please approve which phases should be implemented:

- [ ] Phase 1 — images + remove runtime DDL
- [ ] Phase 2 — caching + query cleanup + rate limiting
- [ ] Phase 3 — admin splitting + indexes + proxy/security headers
- [ ] All phases
- [ ] Only specific items (write item numbers):

**Approved by:** ____________________  
**Date:** ____________________

---

## 6. Implementation status (applied)

All items below are implemented and verified in the working tree.

### Phase 1 — Quick wins

- **Hero images optimised:** the 1.65 MB desktop PNG and 1.22 MB mobile PNG were converted to WebP.
  - Desktop: `hero-desktop-1920.webp` — **47 KB** (down from 1.65 MB).
  - Desktop smaller: `hero-desktop-1280.webp` — **29 KB**.
  - Mobile: `hero-mobile-1164.webp` — **36 KB** (down from 1.22 MB).
  - Mobile smaller: `hero-mobile-640.webp` — **18 KB**.
  - CSS now serves the correct size per breakpoint (≤1050px and ≤700px).
- **Unused large assets removed:** `rado-hero-background.png` (1.38 MB) and `rado-hero-model-cutout.png` (1.06 MB) were deleted, along with the old banner PNGs.
- **Next image optimisation enabled:** removed `images.unoptimized: true`, enabled AVIF/WebP output, and added `sharp` as a dependency.
- **Runtime DDL removed** from every request path:
  - `app/page.tsx`, `app/products/[sku]/page.tsx`, `app/admin/page.tsx`, `app/admin/orders/[orderNumber]/page.tsx`.
  - `app/api/orders/route.ts`, `app/api/admin/products/route.ts`.
  - `app/api/admin/taxonomies/route.ts` no longer runs `CREATE TABLE` or seed `INSERT`s on every request.
- **Schema updated and applied:** `db/schema.sql` now owns all tables, columns and indexes. The taxonomy seed `INSERT`s were removed from it, so running a migration only updates the schema and never writes demo/seed data.
- **Safe, automatic migrations:**
  - `scripts/db-migrate.mjs` is schema-only and idempotent. It refuses to run if the SQL contains `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `DROP TABLE`, `DROP COLUMN`, `DROP SCHEMA` or `DROP DATABASE`, so production rows can never be deleted by a migration.
  - The whole file runs in one transaction behind `pg_advisory_xact_lock`, so concurrent deploys cannot collide and a failure rolls everything back.
  - `pnpm build` and the `vercel-build` script both run the migration, so a GitHub push deploys and updates tables automatically. If `DATABASE_URL` is missing the step is skipped with a warning instead of breaking the build.
- **Collection sections on the homepage:** every visible collection now renders its own product section (New Arrivals first). Collections can be hidden/shown from Admin → Collections with an eye toggle, which is stored in `store_taxonomies.is_visible` and revalidates the storefront. Hidden collections also drop out of the navigation dropdowns.
- **Product editor uses real collections:** the hard-coded "The Everyday Edit" / "Layering Pieces" options were removed; the dropdown is built from the store's collection taxonomies only.

### Phase 2 — Caching and queries

- **Homepage ISR:** `export const revalidate = 60` (was `force-dynamic`). Build output shows `/` as static with 1-minute revalidation.
- **Product pages SSG + ISR:** `generateStaticParams()` pre-renders up to 500 active SKUs; `revalidate = 60` keeps them fresh. Build output shows the product pages as `● (SSG)`.
- **On-demand revalidation:** product create/update/delete, taxonomy changes, and new orders call `revalidateStorefront()` to refresh `/` and `/products/[sku]`.
- **Product double query fixed:** new `lib/store-products.ts` wraps the product lookup in React `cache()`, shared by `generateMetadata()` and the page. Navigation lookup now runs in parallel.
- **Rate limiting added:**
  - `/api/orders` — 10 attempts per 10 minutes per IP.
  - `/api/orders/track` — 30 attempts per 10 minutes per IP.
  - Failures in the rate-limit store never block checkout or tracking.

### Phase 3 — Admin, indexes, and security

- **Full admin tab code-splitting:** Overview, Orders, Products, Marketing & SEO, Settings, Catalog Manager, and the Product Editor each ship as separate dynamic chunks. The initial admin route JS dropped from ~156 KB raw / ~54 KB gzip to ~114 KB raw / ~41 KB gzip.
- **Server-side admin pagination:** products and orders are paginated at 20 rows per page through new `GET /api/admin/products` and `GET /api/admin/orders` handlers. Search and status/category filters run in PostgreSQL, so the browser no longer downloads the whole catalogue or order history.
- **Admin aggregate metrics:** the dashboard loads stock totals, low-stock count, product count, and order count with aggregate SQL instead of loading every product row.
- **Composite indexes added:** `store_products ("userId", status, created_at DESC)`, `store_orders ("userId", created_at DESC)`, and a unique partial index on `("userId", idempotency_key)`.
- **Database pool tuned:** default raised from 5 to 10 connections and made configurable with `DATABASE_POOL_MAX`. A local 200-query concurrency benchmark showed no regression and a small improvement under cold concurrency.
- **Dead code removed:** `components/product-purchase.tsx` and `components/ui/button.tsx` were deleted after confirming they had no imports.
- **`proxy.ts` added** as defense-in-depth:
  - Unauthenticated `/admin/*` requests redirect to `/admin/sign-in`.
  - Unauthenticated `/api/admin/*` requests return `401`.
  - `/admin/sign-in`, `/admin/setup`, `/admin/reset-password`, `/api/admin/setup`, and `/api/admin/recover-password` stay public.
  - Real session + admin-role checks remain inside each page and route.
- **Security headers extended:** `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'`.

### Remaining known item

- CSP currently only sets `frame-ancestors`. A full content policy needs careful testing against Next.js inline scripts/styles before it can be enabled.

### Verification

- `pnpm exec tsc --noEmit` — passed.
- `pnpm build` — passed. `/` is static with 1-minute ISR; product pages are SSG with 1-minute ISR; proxy is active.
- Admin bundle measurement: initial route JS ~114 KB raw / ~41 KB gzip; each tab is a separate chunk (Overview ~6.3 KB gzip, Products ~6.5 KB gzip, Orders ~4.7 KB gzip, Marketing ~0.9 KB gzip, Settings ~0.7 KB gzip).
- Runtime smoke test on a production server:
  - `/` → `200`.
  - `/admin` without a session → `307` to `/admin/sign-in`.
  - `PATCH /api/admin/orders` without a session → `401`.
  - `/products/JEN-023` → `200`, `x-nextjs-cache: HIT`, `Cache-Control: s-maxage=60`.
  - `/api/orders/track` with invalid input → `400` (rate limiter did not break the route).
  - `/images/hero-desktop-1920.webp` → `200`, 47.8 KB; old PNG → `404`.
  - `/_next/image` optimizer → `200`.

---

## 7. Files reviewed

- `app/page.tsx`
- `app/products/[sku]/page.tsx`
- `app/admin/page.tsx`
- `app/admin/orders/[orderNumber]/page.tsx`
- `app/api/orders/route.ts`
- `app/api/orders/track/route.ts`
- `app/api/admin/**/route.ts`
- `app/globals.css`
- `components/admin-dashboard.tsx`
- `components/admin/*` (new split panels)
- `components/storefront.tsx`
- `components/product-experience.tsx`
- `lib/db.ts`
- `lib/admin-auth.ts`
- `lib/auth.ts`
- `lib/store-navigation.ts`
- `lib/store-products.ts` (new)
- `lib/rate-limit.ts` (new)
- `lib/store-revalidate.ts` (new)
- `lib/admin-sections.ts`
- `proxy.ts` (new)
- `next.config.mjs`
- `db/schema.sql`
- `scripts/db-migrate.mjs`
- `public/images/*`

**Verification run:** `pnpm exec tsc --noEmit`, `pnpm build`, production bundle measurement, middleware/proxy manifest check, PostgreSQL lock-function check, production server smoke tests, and image-optimizer checks for local and remote images.
