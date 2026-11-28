import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { ADMIN_PAGE_SIZE } from '@/lib/admin-pagination'
import { pool } from '@/lib/db'
import { isOrderStatus, statusLabel } from '@/lib/order-status'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const params = new URL(request.url).searchParams
  const requestedPage = Math.max(1, Number(params.get('page')) || 1)
  const search = (params.get('search') || '').trim().slice(0, 80)
  const status = (params.get('status') || '').trim().toLowerCase()
  const values: unknown[] = [session.user.id]
  const filters = ['"userId" = $1']
  if (search) {
    values.push(`%${search}%`)
    filters.push(`(order_number ILIKE $${values.length} OR customer_name ILIKE $${values.length})`)
  }
  if (status && status !== 'all orders' && isOrderStatus(status)) {
    values.push(status)
    filters.push(`status = $${values.length}`)
  }
  const where = filters.join(' AND ')
  try {
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM store_orders WHERE ${where}`,
      values,
    )
    const total = Number(countResult.rows[0]?.total ?? 0)
    const pageCount = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
    const page = Math.min(requestedPage, pageCount)
    const offset = (page - 1) * ADMIN_PAGE_SIZE
    const result = await pool.query(
      `SELECT order_number, customer_name, total, status, created_at FROM store_orders WHERE ${where} ORDER BY created_at DESC LIMIT ${ADMIN_PAGE_SIZE} OFFSET ${offset}`,
      values,
    )
    return NextResponse.json({
      orders: result.rows.map((row) => ({
        id: row.order_number,
        customer: row.customer_name,
        date: new Date(row.created_at).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        total: `৳${Number(row.total).toLocaleString('en-BD', { minimumFractionDigits: 2 })}`,
        status: statusLabel(row.status),
      })),
      total,
      page,
      pageCount,
    })
  } catch {
    return NextResponse.json({ error: 'Could not load orders.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim().slice(0, 40) : ''
  const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : ''
  if (!orderNumber || !isOrderStatus(status)) {
    return NextResponse.json({ error: 'Choose a valid order and status.' }, { status: 400 })
  }

  try {
    const result = await pool.query(
      'UPDATE store_orders SET status = $3 WHERE "userId" = $1 AND upper(order_number) = upper($2) RETURNING order_number, status',
      [session.user.id, orderNumber, status]
    )
    if (!result.rowCount) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    return NextResponse.json({ order: { id: result.rows[0].order_number, status: result.rows[0].status } })
  } catch {
    return NextResponse.json({ error: 'Could not update the order status. Please try again.' }, { status: 500 })
  }
}
