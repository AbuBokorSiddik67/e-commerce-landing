'use client'

import { MoreHorizontal } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { statusBadgeClass } from '@/lib/order-status'
import type { AdminOrder } from './types'

export function OrdersTable({
  orders,
  detailed = false,
  onOpenStatus,
  emptyMessage = 'Orders will appear here once your store receives them.',
}: {
  orders: AdminOrder[]
  detailed?: boolean
  onOpenStatus?: (order: AdminOrder) => void
  emptyMessage?: string
}) {
  const router = useRouter()
  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>ORDER</th>
          <th>CUSTOMER</th>
          <th>DATE</th>
          <th>TOTAL</th>
          <th>STATUS</th>
          {detailed && (
            <th>
              <span className="sr-only">Actions</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {orders.length ? (
          orders.map((order) => (
            <tr
              key={order.id}
              className={detailed ? 'order-row' : undefined}
              onClick={
                detailed
                  ? () =>
                      router.push(
                        `/admin/orders/${encodeURIComponent(order.id)}`,
                      )
                  : undefined
              }
            >
              <td className="order-id">
                {detailed ? (
                  <Link
                    href={`/admin/orders/${encodeURIComponent(order.id)}`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {order.id}
                  </Link>
                ) : (
                  order.id
                )}
              </td>
              <td>{order.customer}</td>
              <td>{order.date}</td>
              <td className="order-total">{order.total}</td>
              <td>
                <span
                  className={`status-badge ${statusBadgeClass(order.status)}`}
                >
                  <i />
                  {order.status}
                </span>
              </td>
              {detailed && (
                <td>
                  <button
                    className="table-action"
                    aria-label={`Update status for order ${order.id}`}
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      event.stopPropagation()
                      onOpenStatus?.(order)
                    }}
                  >
                    <MoreHorizontal />
                  </button>
                </td>
              )}
            </tr>
          ))
        ) : (
          <tr>
            <td className="empty-table" colSpan={detailed ? 6 : 5}>
              {emptyMessage}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  )
}
