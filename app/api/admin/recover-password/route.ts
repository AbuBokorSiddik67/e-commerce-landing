import { createHash, timingSafeEqual } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { NextResponse } from 'next/server'
import { pool } from '@/lib/db'

export const runtime = 'nodejs'

function matchesSecret(expectedSecret: string, submittedSecret: string) {
  const expected = Buffer.from(expectedSecret)
  const submitted = Buffer.from(submittedSecret)
  return expected.length === submitted.length && timingSafeEqual(expected, submitted)
}

export async function POST(request: Request) {
  const recoveryToken = process.env.STORE_ADMIN_SETUP_TOKEN
  const adminEmail = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!recoveryToken || !adminEmail) {
    return NextResponse.json({ error: 'Recovery is not configured.' }, { status: 503 })
  }

  const requestOrigin = request.headers.get('origin')
  if (!requestOrigin || requestOrigin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 })
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown'
  const rateKey = createHash('sha256').update(`recovery:${ip}`).digest('hex')
  const limited = await pool.query(
    `INSERT INTO store_rate_limits (key, window_start, attempts) VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       attempts = CASE WHEN store_rate_limits.window_start < now() - interval '15 minutes' THEN 1 ELSE store_rate_limits.attempts + 1 END,
       window_start = CASE WHEN store_rate_limits.window_start < now() - interval '15 minutes' THEN now() ELSE store_rate_limits.window_start END
     RETURNING attempts`, [rateKey]
  )
  if (Number(limited.rows[0]?.attempts) > 5) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 })
  }

  let body: { email?: unknown; setupToken?: unknown; password?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const submittedToken = typeof body.setupToken === 'string' ? body.setupToken : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (
    !matchesSecret(recoveryToken, submittedToken) ||
    email !== adminEmail ||
    password.length < 12 ||
    password.length > 128
  ) {
    return NextResponse.json({ error: 'We could not verify those recovery details.' }, { status: 400 })
  }

  const passwordHash = await hashPassword(password)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const updated = await client.query(
      `UPDATE "account" SET password = $1, "updatedAt" = now()
       WHERE "userId" = (SELECT id FROM "user" WHERE email = $2 AND role = 'admin')
         AND "providerId" = 'credential'
       RETURNING "userId"`,
      [passwordHash, adminEmail]
    )
    const userId = updated.rows[0]?.userId as string | undefined
    if (!userId) {
      await client.query('ROLLBACK')
      return NextResponse.json({ error: 'We could not verify those recovery details.' }, { status: 400 })
    }
    await client.query('DELETE FROM "session" WHERE "userId" = $1', [userId])
    await client.query('COMMIT')
    return NextResponse.json({ ok: true })
  } catch {
    await client.query('ROLLBACK')
    return NextResponse.json({ error: 'Password recovery could not be completed.' }, { status: 500 })
  } finally {
    client.release()
  }
}
