import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, LifeBuoy } from 'lucide-react'
import { StoreStaticShell } from '@/components/store-static-shell'

export const metadata: Metadata = {
  title: 'Page not found — RADO-FASHION',
  description: 'The page you are looking for could not be found. Browse the collection or return to the RADO-FASHION home page.',
}

export default function NotFound() {
  return <StoreStaticShell>
    <main className="info-page error-page">
      <p className="eyebrow">404 — PAGE NOT FOUND</p>
      <h1>This page has<br />wandered off.</h1>
      <p className="info-lead">The page you are looking for does not exist, may have moved, or the link you followed is no longer available.</p>
      <div className="info-rule" />
      <div className="error-actions">
        <Link className="button-dark" href="/">Back to home <ArrowRight aria-hidden="true" /></Link>
        <Link className="text-link" href="/#all-products">Browse the collection</Link>
      </div>
      <p className="error-help"><LifeBuoy aria-hidden="true" /> Need a hand? Visit <Link href="/support">support</Link>, <Link href="/track-order">track your order</Link>, or <Link href="/contact">contact us</Link>.</p>
    </main>
  </StoreStaticShell>
}
