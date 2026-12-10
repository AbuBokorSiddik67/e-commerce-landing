import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { AdminDashboard } from '@/components/admin-dashboard'
import { ADMIN_PAGE_SIZE } from '@/lib/admin-pagination'
import { adminSectionFromSlug } from '@/lib/admin-sections'
import { statusLabel } from '@/lib/order-status'

export const dynamic = 'force-dynamic'

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    const count = await pool.query('SELECT 1 FROM "user" LIMIT 1')
    redirect(count.rowCount ? '/admin/sign-in' : '/admin/setup')
  }
  if (session.user.role !== 'admin') redirect('/')

  const [productsResult, productCountResult, productStatsResult, ordersResult, revenueResult, settingsResult, summaryResult] = await Promise.all([
    pool.query('SELECT id, name, sku, category, collection, description, price, sale_price, stock, piece, combo_pieces, combo_discount, status, image_url, variants FROM store_products WHERE "userId" = $1 ORDER BY created_at DESC LIMIT $2', [session.user.id, ADMIN_PAGE_SIZE]),
    pool.query('SELECT COUNT(*)::int AS total FROM store_products WHERE "userId" = $1', [session.user.id]),
    pool.query('SELECT COALESCE(SUM(stock), 0)::int AS total_stock, COUNT(*) FILTER (WHERE stock < 5)::int AS low_stock FROM store_products WHERE "userId" = $1', [session.user.id]),
    pool.query('SELECT order_number, customer_name, total, status, created_at FROM store_orders WHERE "userId" = $1 ORDER BY created_at DESC LIMIT $2', [session.user.id, ADMIN_PAGE_SIZE]),
    pool.query(`SELECT to_char(day, 'Mon DD') AS label, COALESCE(SUM(o.total), 0)::text AS total FROM generate_series(current_date - interval '11 days', current_date, interval '1 day') AS series(day) LEFT JOIN store_orders o ON o."userId" = $1 AND o.created_at::date = series.day::date AND o.status IN ('confirmed', 'shipped', 'delivered') GROUP BY series.day ORDER BY series.day`, [session.user.id]),
    pool.query('SELECT store_name, store_url, contact_email, currency, seo_title, seo_description, analytics_id FROM store_settings WHERE "userId" = $1', [session.user.id]),
    pool.query(`SELECT COALESCE(SUM(total) FILTER (WHERE status IN ('confirmed', 'shipped', 'delivered')), 0)::text AS gross, COUNT(*)::int AS total_orders, COUNT(*) FILTER (WHERE status IN ('confirmed', 'shipped', 'delivered'))::int AS confirmed_orders FROM store_orders WHERE "userId" = $1`, [session.user.id]),
  ])
  const products = productsResult.rows.map((row) => ({ id: row.id, name: row.name, sku: row.sku, category: row.category, collection: row.collection, description: row.description, price: Number(row.price), salePrice: row.sale_price === null || row.sale_price === undefined ? null : Number(row.sale_price), stock: Number(row.stock), piece: Number(row.piece) >= 1 ? Number(row.piece) : 1, comboPieces: row.combo_pieces === null || row.combo_pieces === undefined ? null : Number(row.combo_pieces), comboDiscount: row.combo_discount === null || row.combo_discount === undefined ? null : Number(row.combo_discount), status: row.status === 'active' ? 'Active' : row.status === 'draft' ? 'Draft' : 'Archived', image: row.image_url || '', variants: Array.isArray(row.variants) ? row.variants : [] }))
  const orders = ordersResult.rows.map((row) => ({ id: row.order_number, customer: row.customer_name, date: new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), total: `৳${Number(row.total).toLocaleString('en-BD', { minimumFractionDigits: 2 })}`, status: statusLabel(row.status) }))
  const productTotal = Number(productCountResult.rows[0]?.total ?? 0)
  const productStock = Number(productStatsResult.rows[0]?.total_stock ?? 0)
  const lowStockCount = Number(productStatsResult.rows[0]?.low_stock ?? 0)
  const dailyRevenue = revenueResult.rows.map((row) => Number(row.total))
  const grossRevenue = Number(summaryResult.rows[0]?.gross ?? 0)
  const orderCount = Number(summaryResult.rows[0]?.total_orders ?? 0)
  const confirmedOrderCount = Number(summaryResult.rows[0]?.confirmed_orders ?? 0)
  const row = settingsResult.rows[0]
  const settings = { storeName: row?.store_name ?? 'RADO-FASHION', storeUrl: row?.store_url ?? 'https://jenniferstudio.com', contactEmail: row?.contact_email ?? 'hello@jenniferstudio.com', currency: 'BDT', seoTitle: row?.seo_title ?? 'RADO-FASHION — Considered modestwear', seoDescription: row?.seo_description ?? 'Thoughtful modest fashion for everyday living.', analyticsId: row?.analytics_id ?? '' }
  const view = (await searchParams).view
  const initialSection = adminSectionFromSlug(Array.isArray(view) ? view[0] : view)
  return <AdminDashboard initialSection={initialSection} initialProducts={products} initialProductTotal={productTotal} productStock={productStock} lowStockCount={lowStockCount} initialOrders={orders} initialOrderTotal={orderCount} dailyRevenue={dailyRevenue} grossRevenue={grossRevenue} orderCount={orderCount} confirmedOrderCount={confirmedOrderCount} settings={settings} />
}
