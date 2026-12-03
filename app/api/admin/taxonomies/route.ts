import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { pool } from '@/lib/db'
import { revalidateStorefront } from '@/lib/store-revalidate'

export const runtime = 'nodejs'

/**
 * Adds existing product categories/collections to the taxonomy table the first
 * time the catalog manager is opened. This is intentionally not part of the
 * migration: migrations only change schema and never insert seed/demo rows.
 */
async function seedGroupsFromProducts(userId: string) {
  const [categories, collections] = await Promise.all([
    pool.query(
      `SELECT 1 FROM store_taxonomies WHERE user_id = $1 AND kind = 'Category' LIMIT 1`,
      [userId],
    ),
    pool.query(
      `SELECT 1 FROM store_taxonomies WHERE user_id = $1 AND kind = 'Collection' LIMIT 1`,
      [userId],
    ),
  ])

  if (!categories.rowCount) {
    await pool.query(
      `INSERT INTO store_taxonomies (user_id, kind, name)
       SELECT $1, 'Category', category FROM store_products
       WHERE "userId" = $1 AND category <> '' GROUP BY category
       ON CONFLICT (user_id, kind, name) DO NOTHING`,
      [userId],
    )
  }

  if (!collections.rowCount) {
    await pool.query(
      `INSERT INTO store_taxonomies (user_id, kind, name)
       SELECT $1, 'Collection', collection FROM store_products
       WHERE "userId" = $1 AND collection <> '' GROUP BY collection
       ON CONFLICT (user_id, kind, name) DO NOTHING`,
      [userId],
    )
    // A brand-new store with no products still needs collections to choose
    // from when the first product is created.
    const after = await pool.query(
      `SELECT 1 FROM store_taxonomies WHERE user_id = $1 AND kind = 'Collection' LIMIT 1`,
      [userId],
    )
    if (!after.rowCount) {
      await pool.query(
        `INSERT INTO store_taxonomies (user_id, kind, name)
         VALUES ($1, 'Collection', 'New Arrivals'), ($1, 'Collection', 'Shirts')
         ON CONFLICT (user_id, kind, name) DO NOTHING`,
        [userId],
      )
    }
  }
}

export async function GET() {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    await seedGroupsFromProducts(session.user.id).catch(() => undefined)
    const result = await pool.query(
      'SELECT id, kind, name, is_visible FROM store_taxonomies WHERE user_id = $1 ORDER BY kind, name',
      [session.user.id],
    )
    return NextResponse.json({ taxonomies: result.rows })
  } catch {
    return NextResponse.json({ error: 'Could not load catalog groups.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }
  const kind = body.kind === 'Category' || body.kind === 'Collection' ? body.kind : null
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : ''
  if (!kind || !name) return NextResponse.json({ error: 'Enter a name and choose a group type.' }, { status: 400 })
  try {
    const result = await pool.query(
      'INSERT INTO store_taxonomies (user_id, kind, name) VALUES ($1, $2, $3) RETURNING id, kind, name, is_visible',
      [session.user.id, kind, name],
    )
    return NextResponse.json({ taxonomy: result.rows[0] }, { status: 201 })
  } catch (error) {
    if ((error as { code?: string }).code === '23505') return NextResponse.json({ error: 'That name already exists.' }, { status: 409 })
    return NextResponse.json({ error: 'Could not create this group.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }
  const id = typeof body.id === 'string' ? body.id : ''
  const hasName = typeof body.name === 'string'
  const hasVisible = typeof body.isVisible === 'boolean'
  const name = hasName ? (body.name as string).trim().slice(0, 60) : ''
  if (!id || (!hasName && !hasVisible)) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
  }
  if (hasName && !name) {
    return NextResponse.json({ error: 'Enter a name.' }, { status: 400 })
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const current = await client.query(
      'SELECT kind, name, is_visible FROM store_taxonomies WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [id, session.user.id],
    )
    if (!current.rowCount) {
      await client.query('ROLLBACK')
      return NextResponse.json({ error: 'Group not found.' }, { status: 404 })
    }
    const row = current.rows[0]
    const nextName = hasName ? name : row.name
    const nextVisible = hasVisible ? (body.isVisible as boolean) : row.is_visible
    const result = await client.query(
      'UPDATE store_taxonomies SET name = $3, is_visible = $4 WHERE id = $1 AND user_id = $2 RETURNING id, kind, name, is_visible',
      [id, session.user.id, nextName, nextVisible],
    )
    if (hasName && nextName !== row.name) {
      const column = row.kind === 'Category' ? 'category' : 'collection'
      await client.query(
        `UPDATE store_products SET ${column} = $3 WHERE "userId" = $1 AND ${column} = $2`,
        [session.user.id, row.name, nextName],
      )
    }
    await client.query('COMMIT')
    if (hasVisible || (hasName && nextName !== row.name)) revalidateStorefront()
    return NextResponse.json({ taxonomy: result.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    if ((error as { code?: string }).code === '23505') return NextResponse.json({ error: 'That name already exists.' }, { status: 409 })
    return NextResponse.json({ error: 'Could not update this group.' }, { status: 500 })
  } finally { client.release() }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }) }
  const id = typeof body.id === 'string' ? body.id : ''
  if (!id) return NextResponse.json({ error: 'A group is required.' }, { status: 400 })
  try {
    const current = await pool.query('SELECT kind, name FROM store_taxonomies WHERE id = $1 AND user_id = $2', [id, session.user.id])
    if (!current.rowCount) return NextResponse.json({ error: 'Group not found.' }, { status: 404 })
    const column = current.rows[0].kind === 'Category' ? 'category' : 'collection'
    const assigned = await pool.query(`SELECT 1 FROM store_products WHERE "userId" = $1 AND ${column} = $2 LIMIT 1`, [session.user.id, current.rows[0].name])
    if (assigned.rowCount) return NextResponse.json({ error: 'This group is assigned to products. Reassign those products before deleting it.' }, { status: 409 })
    await pool.query('DELETE FROM store_taxonomies WHERE id = $1 AND user_id = $2', [id, session.user.id])
    revalidateStorefront()
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete this group.' }, { status: 500 })
  }
}
