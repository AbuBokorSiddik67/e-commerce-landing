import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { ADMIN_PAGE_SIZE } from '@/lib/admin-pagination'
import { pool } from '@/lib/db'
import type { ProductVariant } from '@/lib/product-types'
import { revalidateStorefront } from '@/lib/store-revalidate'

export const runtime = 'nodejs'

type ProductInput = {
  name: string
  category: string
  collection: string
  description: string
  price: number
  salePrice: number | null
  stock: number
  piece: number
  comboPieces: number | null
  comboDiscount: number | null
  image: string
  variants: ProductVariant[]
}

/**
 * Reads the optional combo offer. Both fields must be supplied together, the
 * threshold has to span more than a single pack, and the discount is a percent.
 */
function readCombo(
  body: Record<string, unknown>,
  piece: number,
): { comboPieces: number | null; comboDiscount: number | null } | null {
  const hasPieces =
    body.comboPieces !== null &&
    body.comboPieces !== '' &&
    body.comboPieces !== undefined
  const hasDiscount =
    body.comboDiscount !== null &&
    body.comboDiscount !== '' &&
    body.comboDiscount !== undefined
  if (!hasPieces && !hasDiscount) return { comboPieces: null, comboDiscount: null }
  if (!hasPieces || !hasDiscount) return null
  const pieces = Number(body.comboPieces)
  const discount = Number(body.comboDiscount)
  if (!Number.isInteger(pieces) || pieces <= piece || pieces > 100000) return null
  if (!Number.isFinite(discount) || discount <= 0 || discount > 100) return null
  return { comboPieces: pieces, comboDiscount: Math.round(discount * 100) / 100 }
}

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
  const pieceRaw =
    body.piece === null || body.piece === '' || body.piece === undefined
      ? 1
      : Number(body.piece)
  const piece =
    Number.isInteger(pieceRaw) && pieceRaw >= 1 && pieceRaw <= 100000
      ? pieceRaw
      : null
  const combo = piece === null ? null : readCombo(body, piece)
  const variants = readVariants(body.variants)
  const image = variants?.[0]?.images[0] || ''
  if (!name || !category || !collection || !image || !variants || piece === null || !combo || !Number.isFinite(price) || price <= 0 || price > 1000000 || (salePrice !== null && (!Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= price)) || !Number.isInteger(stock) || stock < 0 || stock > 1000000) return null
  return { name, category, collection, description, price, salePrice, stock, piece, comboPieces: combo.comboPieces, comboDiscount: combo.comboDiscount, image, variants }
}

function formatProduct(row: Record<string, unknown>) {
  return { id: row.id, name: row.name, sku: row.sku, category: row.category, collection: row.collection, description: row.description, price: Number(row.price), salePrice: row.sale_price === null || row.sale_price === undefined ? null : Number(row.sale_price), stock: Number(row.stock), piece: Number(row.piece) >= 1 ? Number(row.piece) : 1, comboPieces: row.combo_pieces === null || row.combo_pieces === undefined ? null : Number(row.combo_pieces), comboDiscount: row.combo_discount === null || row.combo_discount === undefined ? null : Number(row.combo_discount), status: row.status === 'active' ? 'Active' : row.status === 'draft' ? 'Draft' : 'Archived', image: row.image_url || '', variants: Array.isArray(row.variants) ? row.variants : [] }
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
      `SELECT id, name, sku, category, collection, description, price, sale_price, stock, piece, combo_pieces, combo_discount, status, image_url, variants FROM store_products WHERE ${where} ORDER BY created_at DESC LIMIT ${ADMIN_PAGE_SIZE} OFFSET ${offset}`,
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
  if (!input) return NextResponse.json({ error: 'Add a name, category, collection, price, stock, pieces per pack, and at least one color with 1–3 photos and one or more sizes.' }, { status: 400 })
  const sku = `JEN-${randomBytes(3).toString('hex').toUpperCase()}`
  try {
    const result = await pool.query(
      'INSERT INTO store_products (id, "userId", name, sku, category, collection, description, price, sale_price, stock, piece, combo_pieces, combo_discount, status, image_url, variants, updated_at) VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, now()) RETURNING id, name, sku, category, collection, description, price, sale_price, stock, piece, combo_pieces, combo_discount, status, image_url, variants',
      [session.user.id, input.name, sku, input.category, input.collection, input.description, input.price, input.salePrice, input.stock, input.piece, input.comboPieces, input.comboDiscount, 'active', input.image, JSON.stringify(input.variants)]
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
      'UPDATE store_products SET name = $3, category = $4, collection = $5, description = $6, price = $7, sale_price = $8, stock = $9, piece = $10, combo_pieces = $11, combo_discount = $12, image_url = $13, variants = $14::jsonb, updated_at = now() WHERE id = $1 AND "userId" = $2 RETURNING id, name, sku, category, collection, description, price, sale_price, stock, piece, combo_pieces, combo_discount, status, image_url, variants',
      [id, session.user.id, input.name, input.category, input.collection, input.description, input.price, input.salePrice, input.stock, input.piece, input.comboPieces, input.comboDiscount, input.image, JSON.stringify(input.variants)]
    )
    if (!result.rowCount) return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
    revalidateStorefront()
    return NextResponse.json({ product: formatProduct(result.rows[0]) })
  } catch {
    return NextResponse.json({ error: 'Could not update product. Please try again.' }, { status: 500 })
  }
}
