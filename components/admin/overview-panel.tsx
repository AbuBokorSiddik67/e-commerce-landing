'use client'

import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CalendarDays,
  Check,
  ChevronDown,
  MoreHorizontal,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { OrdersTable } from './orders-table'
import type { AdminOrder, AdminProduct } from './types'

type OverviewPanelProps = {
  products: AdminProduct[]
  orders: AdminOrder[]
  revenue: string
  grossRevenue: number
  orderCount: number
  confirmedOrderCount: number
  totalStock: number
  lowStockCount: number
  chartValues: number[]
  period: string
  periods: readonly string[]
  rangeOpen: boolean
  onToggleRange: () => void
  onSelectPeriod: (period: string) => void
  onNavigate: (section: string) => void
}

export function OverviewPanel({
  products,
  orders,
  revenue,
  grossRevenue,
  orderCount,
  confirmedOrderCount,
  totalStock,
  lowStockCount,
  chartValues,
  period,
  periods,
  rangeOpen,
  onToggleRange,
  onSelectPeriod,
  onNavigate,
}: OverviewPanelProps) {
  return (
    <>
      <div className="analytics-toolbar">
        <div className="live-status">
          <span /> All systems looking good
        </div>
        <div className="toolbar-right">
          <span className="updated-label">Updated just now</span>
          <div className="range-select">
            <button className="range-button" onClick={onToggleRange}>
              <CalendarDays />
              {period}
              <ChevronDown />
            </button>
            {rangeOpen && (
              <div className="range-menu">
                {periods.map((option) => (
                  <button key={option} onClick={() => onSelectPeriod(option)}>
                    {option}
                    {period === option && <Check />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <section className="metrics-grid" aria-label="Store metrics">
        <Metric
          label="Gross revenue"
          value={revenue}
          change="—"
          icon={TrendingUp}
          period={period}
        />
        <Metric
          label="Orders"
          value={String(orderCount)}
          change="—"
          icon={ShoppingBag}
          period={period}
        />
        <Metric
          label="Average order value"
          value={`৳${confirmedOrderCount ? (grossRevenue / confirmedOrderCount).toFixed(2) : '0.00'}`}
          change="—"
          icon={Activity}
          period={period}
        />
        <Metric
          label="Products in stock"
          value={String(totalStock)}
          change={`${lowStockCount} low`}
          icon={Boxes}
          period={period}
          stock
        />
      </section>
      <section className="overview-grid">
        <article className="dashboard-card revenue-card">
          <div className="card-heading">
            <div>
              <p className="card-kicker">REVENUE OVER TIME</p>
              <div className="chart-title">
                {revenue}
                <span className="chart-change">Based on your orders</span>
              </div>
            </div>
            <button className="quiet-action" aria-label="More chart options">
              <MoreHorizontal />
            </button>
          </div>
          <div className="chart-wrap">
            <div className="chart-y-labels">
              <span>৳4,000</span>
              <span>৳3,000</span>
              <span>৳2,000</span>
              <span>৳1,000</span>
              <span>৳0</span>
            </div>
            <svg
              className="revenue-chart"
              viewBox="0 0 700 220"
              role="img"
              aria-label={`Revenue chart for the last ${period}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient
                  id="chart-fill"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#a95546" stopOpacity=".17" />
                  <stop offset="100%" stopColor="#a95546" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[20, 65, 110, 155, 200].map((y) => (
                <line
                  key={y}
                  x1="0"
                  x2="700"
                  y1={y}
                  y2={y}
                  stroke="#ece9e4"
                  strokeDasharray="3 5"
                />
              ))}
              <path
                d={`M 0 ${196 - chartValues[0] * 1.6} ${chartValues.map((height, index) => `L ${index * 63.6} ${196 - height * 1.6}`).join(' ')} L 700 200 L 0 200 Z`}
                fill="url(#chart-fill)"
              />
              <path
                d={`M 0 ${196 - chartValues[0] * 1.6} ${chartValues.map((height, index) => `L ${index * 63.6} ${196 - height * 1.6}`).join(' ')}`}
                fill="none"
                stroke="#a95546"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
              {chartValues.map((height, index) => (
                <circle
                  key={index}
                  cx={index * 63.6}
                  cy={196 - height * 1.6}
                  r="3"
                  fill="#fff"
                  stroke="#a95546"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          </div>
          <div className="chart-x-labels">
            <span>Oct 1</span>
            <span>Oct 5</span>
            <span>Oct 10</span>
            <span>Oct 15</span>
            <span>Oct 20</span>
            <span>Oct 25</span>
            <span>Oct 30</span>
          </div>
        </article>
        <article className="dashboard-card source-card">
          <div className="card-heading">
            <div>
              <p className="card-kicker">YOUR CATALOGUE</p>
              <span className="subtle-card-text">Current inventory</span>
            </div>
            <button className="quiet-action" aria-label="More product options">
              <MoreHorizontal />
            </button>
          </div>
          <div className="top-products">
            {products.slice(0, 4).map((product, index) => (
              <div className="top-product" key={product.sku}>
                <span className="rank">0{index + 1}</span>
                <span
                  className="mini-product"
                  style={{ backgroundImage: `url(${product.image})` }}
                />
                <div className="top-product-name">
                  <strong>{product.name}</strong>
                  <small>{product.sku}</small>
                </div>
                <span className="units-sold">{product.stock} in stock</span>
              </div>
            ))}
          </div>
          <button
            className="inline-card-link"
            onClick={() => onNavigate('Products')}
          >
            View products <ArrowRight />
          </button>
        </article>
      </section>
      <section className="dashboard-card orders-card">
        <div className="card-heading">
          <div>
            <p className="card-kicker">RECENT ORDERS</p>
            <span className="subtle-card-text">
              A little look at what&apos;s moving
            </span>
          </div>
          <button
            className="text-link admin-view-all"
            onClick={() => onNavigate('Orders')}
          >
            View all orders <ArrowRight />
          </button>
        </div>
        <OrdersTable orders={orders.slice(0, 3)} />
      </section>
      <div className="admin-footer-note">
        <ShieldCheck /> Your store data is securely stored and protected.
      </div>
    </>
  )
}

function Metric({
  label,
  value,
  change,
  icon: Icon,
  period,
  stock = false,
}: {
  label: string
  value: string
  change: string
  icon: ComponentType<{ className?: string }>
  period: string
  stock?: boolean
}) {
  return (
    <article className="dashboard-card metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <Icon />
      </div>
      <strong className="metric-value">{value}</strong>
      <div className={`metric-delta ${stock ? 'stock-delta' : ''}`}>
        {stock ? <ArrowDownRight /> : <ArrowUpRight />}
        <span>{change}</span>
        <small>{stock ? 'need attention' : `vs. previous ${period}`}</small>
      </div>
    </article>
  )
}
