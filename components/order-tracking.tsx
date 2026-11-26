'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, Search, Truck } from 'lucide-react'

type TrackedOrder = { number: string; status: string; total: number; currency: string; placedAt: string; paymentMethod: string }

export function OrderTracking() {
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setOrder(null); setPending(true)
    const form = new FormData(event.currentTarget)
    try {
      const params = new URLSearchParams({ order: String(form.get('order') || ''), phone: String(form.get('phone') || '') })
      const response = await fetch(`/api/orders/track?${params}`)
      const result = await response.json()
      if (!response.ok) setError(result.error || 'Could not find this order.')
      else setOrder(result.order)
    } catch { setError('Could not look up your order. Please try again.') } finally { setPending(false) }
  }
  return <main className="track-page"><section className="track-card"><span className="track-icon"><Truck /></span><p className="eyebrow">A LITTLE UPDATE</p><h1>Track your order</h1><p>Enter your order number and the phone number used at checkout to see its latest status.</p><form onSubmit={search}><label className="admin-field">Order number<input name="order" required maxLength={40} placeholder="JEN-1234ABCD" /></label><label className="admin-field">Phone number<input name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="01XXXXXXXXX" /></label><button className="button-dark" disabled={pending}>{pending ? 'Looking up…' : <><Search /> Find my order</>}</button></form>{error && <p className="auth-error" role="alert">{error}</p>}{order && <div className="track-result" role="status"><p><span>Order</span><strong>{order.number}</strong></p><p><span>Status</span><strong className="track-status">{order.status}</strong></p><p><span>Placed</span><strong>{new Date(order.placedAt).toLocaleDateString()}</strong></p><p><span>Total</span><strong>৳{order.total.toLocaleString('en-BD', { minimumFractionDigits: 2 })}</strong></p><small>Payment: {order.paymentMethod}</small></div>}<Link className="detail-continue-link" href="/"><ArrowLeft /> Back to the store</Link></section></main>
}
