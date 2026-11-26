'use client'

import Link from 'next/link'
import { ArrowRight, RotateCw } from 'lucide-react'
import { StoreStaticShell } from '@/components/store-static-shell'

export function ErrorFallback({ digest, onRetry }: { digest?: string; onRetry: () => void }) {
  return <StoreStaticShell>
    <main className="info-page error-page" role="alert">
      <p className="eyebrow">SOMETHING WENT WRONG</p>
      <h1>We hit a<br />small snag.</h1>
      <p className="info-lead">This page could not load right now. Nothing you did was lost — please try again, or head back to the shop.</p>
      <div className="info-rule" />
      <div className="error-actions">
        <button className="button-dark" type="button" onClick={() => onRetry()}>
          Try again <RotateCw aria-hidden="true" />
        </button>
        <Link className="text-link" href="/">Back to home <ArrowRight aria-hidden="true" /></Link>
      </div>
      {digest ? <p className="error-reference">Reference: {digest}</p> : null}
      <p className="error-help">Still having trouble? <Link href="/support">Visit support</Link> or <Link href="/contact">contact us</Link> and we will help you get back on track.</p>
    </main>
  </StoreStaticShell>
}
