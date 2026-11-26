-- ---------------------------------------------------------------------------
-- Local development schema for this project (PostgreSQL)
--
-- Apply with:
--   psql "$DATABASE_URL" -f db/schema.sql
--
-- Safe to re-run: every statement uses IF NOT EXISTS. The app itself also runs
-- a few ALTER TABLE ... ADD COLUMN IF NOT EXISTS statements at runtime, but the
-- tables below must exist up front.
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
  payment_method text NOT NULL DEFAULT 'Cash on delivery'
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
ADD COLUMN IF NOT EXISTS delivery_charge numeric(10, 2) NOT NULL DEFAULT 0;

-- Lookup indexes --------------------------------------------------------------
CREATE INDEX IF NOT EXISTS store_products_user_status_idx ON store_products ("userId", status);
CREATE INDEX IF NOT EXISTS store_products_sku_idx ON store_products (sku);
CREATE INDEX IF NOT EXISTS store_orders_user_idx ON store_orders ("userId");
CREATE INDEX IF NOT EXISTS store_orders_number_idx ON store_orders (order_number);
