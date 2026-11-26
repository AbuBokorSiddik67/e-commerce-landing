'use client'

import './globals.css'
import { ErrorFallback } from '@/components/error-fallback'

export default function GlobalError({
  error,
  retry,
  reset,
}: {
  error: unknown
  retry: () => void
  reset: () => void
}) {
  const recover = typeof retry === 'function' ? retry : reset
  const digest = error && typeof error === 'object' && 'digest' in error ? String(error.digest) : undefined

  return <html lang="en">
    <body className="antialiased">
      <title>Something went wrong — RADO-FASHION</title>
      <ErrorFallback digest={digest} onRetry={recover} />
    </body>
  </html>
}
