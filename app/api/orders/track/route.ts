import { NextResponse } from 'next/server'
import { pool } from '@/lib/db'
import { isRateLimited, requestIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    if (await isRateLimited('order-track', requestIp(request), 30, 600)) {
      return NextResponse.json(
        { error: 'Too many tracking attempts. Please wait a few minutes and try again.' },
        { status: 429 },
      )
    }
  } catch {
    // Tracking should still work if the rate-limit store is unavailable.
  }

  const params = new URL(request.url).searchParams
  const orderNumber = params.get('order')?.trim().slice(0, 40) || ''
  const phone = params.get('phone')?.trim().slice(0, 30) || ''
  const phoneDigits = phone.replace(/\D/g, '')
  if (!orderNumber || phoneDigits.length < 7 || phoneDigits.length > 15) return NextResponse.json({ error: 'Enter the order number and phone number used at checkout.' }, { status: 400 })
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!owner) return NextResponse.json({ error: 'Order tracking is unavailable.' }, { status: 503 })
  try {
    const result = await pool.query(`SELECT o.order_number, o.status, o.total, o.created_at, o.payment_method FROM store_orders o JOIN "user" u ON u.id = o."userId" WHERE u.email = $1 AND regexp_replace(coalesce(o.customer_phone, ''), '[^0-9]', '', 'g') = $2 AND upper(o.order_number) = upper($3) LIMIT 1`, [owner, phoneDigits, orderNumber])
    if (!result.rowCount) return NextResponse.json({ error: 'We could not find an order with those details.' }, { status: 404 })
    const order = result.rows[0]
    return NextResponse.json({ order: { number: order.order_number, status: order.status, total: Number(order.total), currency: 'BDT', placedAt: order.created_at, paymentMethod: order.payment_method || 'Cash on delivery' } })
  } catch {
    return NextResponse.json({ error: 'Could not look up your order. Please try again.' }, { status: 500 })
  }
}
