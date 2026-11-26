import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { pool } from '@/lib/db'

export const runtime = 'nodejs'

async function ensureTable() {
  await pool.query(`CREATE TABLE IF NOT EXISTS store_taxonomies (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id text NOT NULL,
    kind text NOT NULL CHECK (kind IN ('Category', 'Collection')),
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, kind, name)
  )`)
  await pool.query(`INSERT INTO store_taxonomies (user_id, kind, name)
    SELECT "userId", 'Category', category FROM store_products WHERE category <> '' GROUP BY "userId", category
    ON CONFLICT (user_id, kind, name) DO NOTHING`)
  await pool.query(`INSERT INTO store_taxonomies (user_id, kind, name)
    SELECT "userId", 'Collection', collection FROM store_products WHERE collection <> '' GROUP BY "userId", collection
    ON CONFLICT (user_id, kind, name) DO NOTHING`)
}

export async function GET() {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    await ensureTable()
    const result = await pool.query('SELECT id, kind, name FROM store_taxonomies WHERE user_id = $1 ORDER BY kind, name', [session.user.id])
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
    await ensureTable()
    const result = await pool.query('INSERT INTO store_taxonomies (user_id, kind, name) VALUES ($1, $2, $3) RETURNING id, kind, name', [session.user.id, kind, name])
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
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : ''
  if (!id || !name) return NextResponse.json({ error: 'Enter a name.' }, { status: 400 })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await ensureTable()
    const current = await client.query('SELECT kind, name FROM store_taxonomies WHERE id = $1 AND user_id = $2', [id, session.user.id])
    if (!current.rowCount) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Group not found.' }, { status: 404 }) }
    const { kind, name: oldName } = current.rows[0]
    const result = await client.query('UPDATE store_taxonomies SET name = $3 WHERE id = $1 AND user_id = $2 RETURNING id, kind, name', [id, session.user.id, name])
    const column = kind === 'Category' ? 'category' : 'collection'
    await client.query(`UPDATE store_products SET ${column} = $3 WHERE "userId" = $1 AND ${column} = $2`, [session.user.id, oldName, name])
    await client.query('COMMIT')
    return NextResponse.json({ taxonomy: result.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    if ((error as { code?: string }).code === '23505') return NextResponse.json({ error: 'That name already exists.' }, { status: 409 })
    return NextResponse.json({ error: 'Could not rename this group.' }, { status: 500 })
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
    await ensureTable()
    const current = await pool.query('SELECT kind, name FROM store_taxonomies WHERE id = $1 AND user_id = $2', [id, session.user.id])
    if (!current.rowCount) return NextResponse.json({ error: 'Group not found.' }, { status: 404 })
    const column = current.rows[0].kind === 'Category' ? 'category' : 'collection'
    const assigned = await pool.query(`SELECT 1 FROM store_products WHERE "userId" = $1 AND ${column} = $2 LIMIT 1`, [session.user.id, current.rows[0].name])
    if (assigned.rowCount) return NextResponse.json({ error: 'This group is assigned to products. Reassign those products before deleting it.' }, { status: 409 })
    await pool.query('DELETE FROM store_taxonomies WHERE id = $1 AND user_id = $2', [id, session.user.id])
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete this group.' }, { status: 500 })
  }
}
