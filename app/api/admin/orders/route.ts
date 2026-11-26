import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { pool } from '@/lib/db'
import { isOrderStatus } from '@/lib/order-status'

export const runtime = 'nodejs'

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
