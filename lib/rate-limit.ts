import { createHash } from 'node:crypto'
import { pool } from '@/lib/db'

export function requestIp(request: Request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

/**
 * Fixed-window rate limit backed by PostgreSQL. Returns `true` when the
 * caller has exceeded `limit` attempts inside `windowSeconds`.
 *
 * Rate-limit failures must never take down a public endpoint, so callers
 * should treat a thrown error as "not limited".
 */
export async function isRateLimited(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
) {
  const key = createHash('sha256').update(`${scope}:${identifier}`).digest('hex')
  const result = await pool.query(
    `INSERT INTO store_rate_limits (key, window_start, attempts) VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       attempts = CASE WHEN store_rate_limits.window_start < now() - ($2::int * interval '1 second') THEN 1 ELSE store_rate_limits.attempts + 1 END,
       window_start = CASE WHEN store_rate_limits.window_start < now() - ($2::int * interval '1 second') THEN now() ELSE store_rate_limits.window_start END
     RETURNING attempts`,
    [key, windowSeconds],
  )
  return Number(result.rows[0]?.attempts) > limit
}
