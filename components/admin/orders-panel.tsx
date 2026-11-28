'use client'

import { ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react'
import { OrdersTable } from './orders-table'
import type { AdminOrder } from './types'

type OrdersPanelProps = {
  orders: AdminOrder[]
  total: number
  search: string
  filter: string
  page: number
  pageCount: number
  loading: boolean
  onSearch: (value: string) => void
  onFilter: (value: string) => void
  onPageChange: (page: number) => void
  onOpenStatus: (order: AdminOrder) => void
  hasFilters: boolean
}

export function OrdersPanel({
  orders,
  total,
  search,
  filter,
  page,
  pageCount,
  loading,
  onSearch,
  onFilter,
  onPageChange,
  onOpenStatus,
  hasFilters,
}: OrdersPanelProps) {
  return (
    <section className="dashboard-card management-card">
      <div className="management-tools">
        <label className="table-search">
          <Search />
          <input
            key="orders-search"
            placeholder="Search orders or customers..."
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </label>
        <label className="filter-select">
          <SlidersHorizontal />
          <select value={filter} onChange={(event) => onFilter(event.target.value)}>
            <option>All orders</option>
            <option>Processing</option>
            <option>Confirmed</option>
            <option>Shipped</option>
            <option>Delivered</option>
            <option>Cancelled</option>
          </select>
          <ChevronDown />
        </label>
      </div>
      <div className={`table-scroll ${loading ? 'table-loading' : ''}`}>
        <OrdersTable
          orders={orders}
          detailed
          onOpenStatus={onOpenStatus}
          emptyMessage={
            hasFilters
              ? 'No orders match your search or filter.'
              : undefined
          }
        />
      </div>
      <div className="table-footer">
        <span>
          Showing {orders.length} of {total} orders
        </span>
        <div>
          <button
            aria-label="Previous page"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            <ChevronLeft />
          </button>
          <span>
            {page} / {pageCount}
          </span>
          <button
            aria-label="Next page"
            disabled={page >= pageCount || loading}
            onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  )
}
