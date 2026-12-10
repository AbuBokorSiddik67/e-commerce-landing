import 'server-only'
import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { pgTable, text, timestamp, boolean, integer, numeric, jsonb } from 'drizzle-orm/pg-core'

const globalForDb = globalThis as typeof globalThis & { pgPool?: Pool }
const isNewPool = !globalForDb.pgPool
const configuredPoolMax = Number(process.env.DATABASE_POOL_MAX)
const poolMax =
  Number.isInteger(configuredPoolMax) && configuredPoolMax > 0
    ? configuredPoolMax
    : 10
export const pool = globalForDb.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: poolMax, ssl: { rejectUnauthorized: false } })
// An idle PostgreSQL client can emit an "error" event (for example when the
// database restarts or drops the connection). Without a listener Node treats
// that as an unhandled error and crashes the whole server, so log it instead
// and let the pool open a fresh connection on the next query.
if (isNewPool) {
  pool.on('error', (error) => {
    console.error('[db] Unexpected error on idle PostgreSQL client:', error)
  })
}
if (process.env.NODE_ENV !== 'production') globalForDb.pgPool = pool

export const user = pgTable('user', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false), image: text('image'), role: text('role').notNull().default('user'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})
export const session = pgTable('session', {
  id: text('id').primaryKey(), expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(), token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ipAddress'), userAgent: text('userAgent'), userId: text('userId').notNull(),
})
export const account = pgTable('account', {
  id: text('id').primaryKey(), accountId: text('accountId').notNull(), providerId: text('providerId').notNull(), userId: text('userId').notNull(),
  accessToken: text('accessToken'), refreshToken: text('refreshToken'), idToken: text('idToken'), accessTokenExpiresAt: timestamp('accessTokenExpiresAt', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt', { withTimezone: true }), scope: text('scope'), password: text('password'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})
export const verification = pgTable('verification', {
  id: text('id').primaryKey(), identifier: text('identifier').notNull(), value: text('value').notNull(), expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(), updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
})
export const storeProducts = pgTable('store_products', {
  id: text('id').primaryKey(), userId: text('userId').notNull(), name: text('name').notNull(), sku: text('sku').notNull(), category: text('category').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(), salePrice: numeric('sale_price', { precision: 10, scale: 2 }), stock: integer('stock').notNull(), status: text('status').notNull(), imageUrl: text('image_url'),
  collection: text('collection').notNull().default('New arrivals'), description: text('description').notNull().default(''),
  variants: jsonb('variants').$type<{ color: string; images: string[]; sizes: string[] }[]>().notNull().default([]),
  piece: integer('piece').notNull().default(1), comboPieces: integer('combo_pieces'), comboDiscount: numeric('combo_discount', { precision: 5, scale: 2 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
export const storeOrders = pgTable('store_orders', {
  id: text('id').primaryKey(), userId: text('userId').notNull(), orderNumber: text('order_number').notNull(), customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email'), total: numeric('total', { precision: 10, scale: 2 }).notNull(), status: text('status').notNull(), note: text('note'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
export const storeSettings = pgTable('store_settings', {
  userId: text('userId').primaryKey(), storeName: text('store_name').notNull(), storeUrl: text('store_url').notNull(), contactEmail: text('contact_email').notNull(),
  currency: text('currency').notNull(), seoTitle: text('seo_title').notNull(), seoDescription: text('seo_description').notNull(), analyticsId: text('analytics_id').notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
export const storeRateLimits = pgTable('store_rate_limits', {
  key: text('key').primaryKey(), windowStart: timestamp('window_start', { withTimezone: true }).notNull().defaultNow(), attempts: integer('attempts').notNull().default(0),
})
// drizzle-orm v1 changed the API: the client is passed as `{ client }` instead
// of `drizzle(pool, ...)`. Passing the pool positionally silently creates a new
// `pg.Pool()` without the connection string, which fails auth with
// "client password must be a string".
export const db = drizzle({ client: pool })
