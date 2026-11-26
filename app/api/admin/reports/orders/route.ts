import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/admin-auth'
import { pool } from '@/lib/db'

export const runtime = 'nodejs'

type OrderItem = { name?: string; color?: string; size?: string; quantity?: number }

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export async function GET() {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const result = await pool.query(
      'SELECT order_number, created_at, customer_name, customer_email, customer_phone, shipping_address, items, total, status, payment_method FROM store_orders WHERE "userId" = $1 ORDER BY created_at DESC',
      [session.user.id]
    )

    const header = ['Order', 'Date', 'Customer', 'Email', 'Phone', 'Address', 'Items', 'Total (BDT)', 'Status', 'Payment method']
    const lines = [header.map(csvCell).join(',')]

    for (const row of result.rows) {
      const items = Array.isArray(row.items)
        ? (row.items as OrderItem[])
            .map((item) => {
              const variant = [item.color, item.size].filter(Boolean).join('/')
              return `${item.name ?? ''}${variant ? ` (${variant})` : ''} x${item.quantity ?? 0}`
            })
            .join(' | ')
        : ''

      lines.push(
        [
          row.order_number,
          new Date(row.created_at).toISOString(),
          row.customer_name,
          row.customer_email ?? '',
          row.customer_phone ?? '',
          row.shipping_address ?? '',
          items,
          Number(row.total).toFixed(2),
          row.status,
          row.payment_method ?? 'Cash on delivery',
        ]
          .map(csvCell)
          .join(',')
      )
    }

    // The BOM keeps non-ASCII characters (e.g. names) readable in Excel.
    const csv = `\uFEFF${lines.join('\r\n')}\r\n`
    const filename = `orders-report-${new Date().toISOString().slice(0, 10)}.csv`

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="${filename}"`,
        'cache-control': 'no-store',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Could not generate the report. Please try again.' }, { status: 500 })
  }
}
