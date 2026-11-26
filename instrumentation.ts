import type { Instrumentation } from 'next'

/**
 * Logs every server-side error captured by Next.js so it can be traced back to
 * the reference shown on the error page. Add your observability provider here
 * (Sentry, Axiom, etc.) in place of the console call if needed.
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const message = error instanceof Error ? error.message : String(error)
  const stack = error instanceof Error ? error.stack : undefined
  const digest = error && typeof error === 'object' && 'digest' in error ? String(error.digest) : undefined

  console.error('[server-error]', {
    message,
    digest,
    stack,
    method: request.method,
    path: request.path,
    routePath: context.routePath,
    routeType: context.routeType,
  })
}
