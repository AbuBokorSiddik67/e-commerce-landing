'use client'

import { useEffect } from 'react'
import { ErrorFallback } from '@/components/error-fallback'

export default function ErrorPage({
  error,
  retry,
  reset,
}: {
  error: unknown
  retry: () => void
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const recover = typeof retry === 'function' ? retry : reset
  const digest = error && typeof error === 'object' && 'digest' in error ? String(error.digest) : undefined

  return <ErrorFallback digest={digest} onRetry={recover} />
}
