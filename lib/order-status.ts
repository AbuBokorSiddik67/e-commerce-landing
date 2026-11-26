export const ORDER_STATUSES = ['processing', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  processing: 'Processing',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

// Orders count as revenue only after they have been confirmed by the store owner.
export const REVENUE_STATUSES: readonly OrderStatus[] = ['confirmed', 'shipped', 'delivered']

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value)
}

export function statusLabel(status: string): string {
  const key = status.trim().toLowerCase() as OrderStatus
  return ORDER_STATUS_LABELS[key] ?? status
}

export function statusBadgeClass(status: string): string {
  switch (status.trim().toLowerCase()) {
    case 'delivered':
      return 'status-active'
    case 'processing':
      return 'status-processing'
    case 'confirmed':
      return 'status-confirmed'
    case 'cancelled':
      return 'status-cancelled'
    default:
      return 'status-shipped'
  }
}
