'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { ORDER_STATUSES, statusBadgeClass, statusLabel } from '@/lib/order-status'

export function OrderDetailStatus({ orderNumber, status }: { orderNumber: string; status: string }) {
  const router = useRouter()
  const [current, setCurrent] = useState(status.toLowerCase())
  const [pending, setPending] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function update(next: string) {
    if (next === current) return
    setPending(next)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/orders', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderNumber, status: next }) })
      const result = await response.json().catch(() => null)
      if (!response.ok) { setError(result?.error || 'Could not update the order status.'); return }
      setCurrent(next)
      setNotice(`Order marked as ${statusLabel(next)}`)
      router.refresh()
    } catch {
      setError('Could not update the order status. Please try again.')
    } finally {
      setPending(null)
    }
  }

  return <section className="dashboard-card order-detail-card">
    <div className="order-card-heading"><div><p className="card-kicker">FULFILMENT</p><h2>Order status</h2></div><span className={`status-badge ${statusBadgeClass(current)}`}><i />{statusLabel(current)}</span></div>
    <div className="status-options order-status-options">{ORDER_STATUSES.map((option) => <button key={option} type="button" className={current === option ? 'active' : ''} disabled={pending !== null} onClick={() => update(option)}><span>{pending === option ? `Marking as ${statusLabel(option)}…` : statusLabel(option)}</span>{current === option && <Check />}</button>)}</div>
    {notice && <p className="order-status-note" role="status"><Check /> {notice}</p>}
    {error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
