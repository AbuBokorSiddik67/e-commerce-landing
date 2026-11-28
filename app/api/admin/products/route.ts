import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { ADMIN_PAGE_SIZE } from '@/lib/admin-pagination'
import { pool } from '@/lib/db'
import type { ProductVariant } from '@/lib/product-types'
import { revalidateStorefront } from '@/lib/store-revalidate'

export const runtime = 'nodejs'

type ProductInput = { name: string; category: string; collection: string; description: string; price: number; salePrice: number | null; stock: number; image: string; variants: ProductVariant[] }

function readVariants(value: unknown): ProductVariant[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 8) return null
  const colors = new Set<string>()
  const variants: ProductVariant[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') return null
    const color = 'color' in entry && typeof entry.color === 'string' ? entry.color.trim().slice(0, 40) : ''
    const images: unknown[] = 'images' in entry && Array.isArray(entry.images) ? entry.images : []
    const sizes: unknown[] = 'sizes' in entry && Array.isArray(entry.sizes) ? entry.sizes : []
    const normalizedImages = images.filter((image): image is string => typeof image === 'string').map((image) => image.trim()).filter(Boolean)
    const normalizedSizes = sizes.filter((size): size is string => typeof size === 'string').map((size) => size.trim().slice(0, 20)).filter(Boolean)
    const colorKey = color.toLocaleLowerCase()
    if (!color || colors.has(colorKey) || normalizedImages.length < 1 || normalizedImages.length > 3 || normalizedImages.some((image) => image.length > 2048 || !image.startsWith('https://')) || normalizedSizes.length < 1 || normalizedSizes.length > 12 || new Set(normalizedSizes.map((size) => size.toLocaleLowerCase())).size !== normalizedSizes.length) return null
    colors.add(colorKey)
    variants.push({ color, images: normalizedImages, sizes: normalizedSizes })
  }
  return variants
}

function readProductInput(body: Record<string, unknown>): ProductInput | null {
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 60) : ''
  const collection = typeof body.collection === 'string' ? body.collection.trim().slice(0, 60) : ''
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : ''
  const price = Number(body.price)
  const salePrice = body.salePrice === null || body.salePrice === '' || body.salePrice === undefined ? null : Number(body.salePrice)
  const stock = Number(body.stock)
  const variants = readVariants(body.variants)
  const image = variants?.[0]?.images[0] || ''
  if (!name || !category || !collection || !image || !variants || !Number.isFinite(price) || price <= 0 || price > 1000000 || (salePrice !== null && (!Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= price)) || !Number.isInteger(stock) || stock < 0 || stock > 1000000) return null
  return { name, category, collection, description, price, salePrice, stock, image, variants }
}

function formatProduct(row: Record<string, unknown>) {
  return { id: row.id, name: row.name, sku: row.sku, category: row.category, collection: row.collection, description: row.description, price: Number(row.price), salePrice: row.sale_price === null || row.sale_price === undefined ? null : Number(row.sale_price), stock: Number(row.stock), status: row.status === 'active' ? 'Active' : row.status === 'draft' ? 'Draft' : 'Archived', image: row.image_url || '', variants: Array.isArray(row.variants) ? row.variants : [] }
}

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const params = new URL(request.url).searchParams
  const requestedPage = Math.max(1, Number(params.get('page')) || 1)
  const search = (params.get('search') || '').trim().slice(0, 80)
  const category = (params.get('category') || '').trim().slice(0, 80)
  const values: unknown[] = [session.user.id]
  const filters = ['"userId" = $1']
  if (search) {
    values.push(`%${search}%`)
    filters.push(`(name ILIKE $${values.length} OR sku ILIKE $${values.length})`)
  }
  if (category && category !== 'All categories') {
    values.push(category)
    filters.push(`category = $${values.length}`)
  }
  const where = filters.join(' AND ')
  try {
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM store_products WHERE ${where}`,
      values,
    )
    const total = Number(countResult.rows[0]?.total ?? 0)
    const pageCount = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
    const page = Math.min(requestedPage, pageCount)
    const offset = (page - 1) * ADMIN_PAGE_SIZE
    const result = await pool.query(
      `SELECT id, name, sku, category, collection, description, price, sale_price, stock, status, image_url, variants FROM store_products WHERE ${where} ORDER BY created_at DESC LIMIT ${ADMIN_PAGE_SIZE} OFFSET ${offset}`,
      values,
    )
    return NextResponse.json({
      products: result.rows.map(formatProduct),
      total,
      page,
      pageCount,
    })
  } catch {
    return NextResponse.json({ error: 'Could not load products.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }
  const input = readProductInput(body)
  if (!input) return NextResponse.json({ error: 'Add a name, category, collection, price, stock, and at least one color with 1–3 photos and one or more sizes.' }, { status: 400 })
  const sku = `JEN-${randomBytes(3).toString('hex').toUpperCase()}`
  try {
    const result = await pool.query(
      'INSERT INTO store_products (id, "userId", name, sku, category, collection, description, price, sale_price, stock, status, image_url, variants, updated_at) VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, now()) RETURNING id, name, sku, category, collection, description, price, sale_price, stock, status, image_url, variants',
      [session.user.id, input.name, sku, input.category, input.collection, input.description, input.price, input.salePrice, input.stock, 'active', input.image, JSON.stringify(input.variants)]
    )
    revalidateStorefront()
    return NextResponse.json({ product: formatProduct(result.rows[0]) }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not save product. Please try again.' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }
  const id = typeof body.id === 'string' ? body.id.trim() : ''
  if (!id) return NextResponse.json({ error: 'A product is required.' }, { status: 400 })
  try {
    const result = await pool.query('DELETE FROM store_products WHERE id = $1 AND "userId" = $2 RETURNING id', [id, session.user.id])
    if (!result.rowCount) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
    revalidateStorefront()
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete product. Please try again.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }
  const id = typeof body.id === 'string' ? body.id.trim() : ''
  const input = readProductInput(body)
  if (!id || !input) return NextResponse.json({ error: 'Enter a valid product, upload an image, choose a category and collection, and provide a valid price and stock quantity.' }, { status: 400 })
  try {
    const result = await pool.query(
      'UPDATE store_products SET name = $3, category = $4, collection = $5, description = $6, price = $7, sale_price = $8, stock = $9, image_url = $10, variants = $11::jsonb, updated_at = now() WHERE id = $1 AND "userId" = $2 RETURNING id, name, sku, category, collection, description, price, sale_price, stock, status, image_url, variants',
      [id, session.user.id, input.name, input.category, input.collection, input.description, input.price, input.salePrice, input.stock, input.image, JSON.stringify(input.variants)]
    )
    if (!result.rowCount) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
    revalidateStorefront()
    return NextResponse.json({ product: formatProduct(result.rows[0]) })
  } catch {
    return NextResponse.json({ error: 'Could not update product. Please try again.' }, { status: 500 })
  }
}
