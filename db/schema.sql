-- ---------------------------------------------------------------------------
-- Local development schema for this project (PostgreSQL)
--
-- Apply with:
--   psql "$DATABASE_URL" -f db/schema.sql
--
-- Safe to re-run: every statement uses IF NOT EXISTS. This file contains only
-- schema changes (tables, columns, indexes) — it never inserts demo/seed data.
-- Run it with:
--   pnpm db:migrate
-- ---------------------------------------------------------------------------

-- Better Auth core tables -----------------------------------------------------
CREATE TABLE IF NOT EXISTS "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  role text NOT NULL DEFAULT 'user',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "account" (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "verification" (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);

-- Store tables ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS store_products (
  id text PRIMARY KEY,
  "userId" text NOT NULL,
  name text NOT NULL,
  sku text NOT NULL,
  category text NOT NULL,
  price numeric(10, 2) NOT NULL,
  sale_price numeric(10, 2),
  stock integer NOT NULL,
  status text NOT NULL DEFAULT 'active',
  image_url text,
  collection text NOT NULL DEFAULT 'New arrivals',
  description text NOT NULL DEFAULT '',
  variants jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_orders (
  id text PRIMARY KEY,
  "userId" text NOT NULL,
  order_number text NOT NULL,
  customer_name text NOT NULL,
  customer_email text,
  total numeric(10, 2) NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_phone text,
  shipping_address text,
  items jsonb,
  payment_method text NOT NULL DEFAULT 'Cash on delivery',
  idempotency_key text
);

CREATE TABLE IF NOT EXISTS store_settings (
  "userId" text PRIMARY KEY,
  store_name text NOT NULL,
  store_url text NOT NULL,
  contact_email text NOT NULL,
  currency text NOT NULL,
  seo_title text NOT NULL,
  seo_description text NOT NULL,
  analytics_id text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS store_taxonomies (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('Category', 'Collection')),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind, name)
);

-- Next Change
ALTER TABLE store_orders
ADD COLUMN IF NOT EXISTS subtotal numeric(10, 2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS delivery_area text,
ADD COLUMN IF NOT EXISTS delivery_charge numeric(10, 2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS idempotency_key text,
ADD COLUMN IF NOT EXISTS note text,
ADD COLUMN IF NOT EXISTS discount_total numeric(10, 2) NOT NULL DEFAULT 0;

-- Product packs and combo offers. `piece` is how many pieces one pack holds;
-- `combo_pieces`/`combo_discount` describe the optional piece-based discount.
ALTER TABLE store_products
ADD COLUMN IF NOT EXISTS piece integer NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS combo_pieces integer,
ADD COLUMN IF NOT EXISTS combo_discount numeric(5, 2);

ALTER TABLE store_orders ALTER COLUMN customer_email DROP NOT NULL;

ALTER TABLE store_taxonomies
ADD COLUMN IF NOT EXISTS is_visible boolean NOT NULL DEFAULT true;

-- Lookup indexes --------------------------------------------------------------
CREATE INDEX IF NOT EXISTS store_products_user_status_idx ON store_products ("userId", status);
CREATE INDEX IF NOT EXISTS store_products_sku_idx ON store_products (sku);
CREATE INDEX IF NOT EXISTS store_products_user_status_created_idx ON store_products ("userId", status, created_at DESC);
CREATE INDEX IF NOT EXISTS store_orders_user_idx ON store_orders ("userId");
CREATE INDEX IF NOT EXISTS store_orders_number_idx ON store_orders (order_number);
CREATE INDEX IF NOT EXISTS store_orders_user_created_idx ON store_orders ("userId", created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS store_orders_idempotency_idx ON store_orders ("userId", idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS store_taxonomies_user_kind_idx ON store_taxonomies (user_id, kind, name);
