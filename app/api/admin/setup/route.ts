import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { pool } from '@/lib/db'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const token = process.env.STORE_ADMIN_SETUP_TOKEN
  const adminEmail = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!token || !adminEmail) return NextResponse.json({ error: 'Admin setup is not configured.' }, { status: 503 })

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown'
  const rateKey = createHash('sha256').update(`setup:${ip}`).digest('hex')
  const limited = await pool.query(
    `INSERT INTO store_rate_limits (key, window_start, attempts) VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       attempts = CASE WHEN store_rate_limits.window_start < now() - interval '15 minutes' THEN 1 ELSE store_rate_limits.attempts + 1 END,
       window_start = CASE WHEN store_rate_limits.window_start < now() - interval '15 minutes' THEN now() ELSE store_rate_limits.window_start END
     RETURNING attempts`, [rateKey]
  )
  if (Number(limited.rows[0]?.attempts) > 5) return NextResponse.json({ error: 'Too many setup attempts. Try again later.' }, { status: 429 })

  const existing = await pool.query('SELECT 1 FROM "user" LIMIT 1')
  if (existing.rowCount) return NextResponse.json({ error: 'Admin setup has already been completed.' }, { status: 409 })

  let body: { name?: unknown; email?: unknown; password?: unknown; setupToken?: unknown }
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
  const submittedToken = typeof body.setupToken === 'string' ? body.setupToken : ''
  const expected = Buffer.from(token)
  const supplied = Buffer.from(submittedToken)
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return NextResponse.json({ error: 'The setup token is incorrect.' }, { status: 401 })
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (email !== adminEmail || !name || password.length < 12 || password.length > 128) return NextResponse.json({ error: 'Use the configured admin email, a name, and a password of at least 12 characters.' }, { status: 400 })

  const url = new URL(request.url)
  const authRequest = new Request(new URL('/api/auth/sign-up/email', url.origin), {
    method: 'POST', headers: { 'content-type': 'application/json', origin: url.origin },
    body: JSON.stringify({ name, email, password }),
  })
  const authResponse = await (await import('@/lib/auth')).auth.handler(authRequest)
  const result = await authResponse.clone().json().catch(() => null) as { user?: { id?: string }; message?: string } | null
  if (!authResponse.ok || !result?.user?.id) return NextResponse.json({ error: result?.message || 'Could not create the admin account.' }, { status: authResponse.status || 400 })

  await pool.query('UPDATE "user" SET role = $1 WHERE id = $2 AND email = $3', ['admin', result.user.id, adminEmail])
  const seed = [
    ['Muria Knit Vest','JEN-023','Layers','48.00',34,'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p4-oTjybHYfpmTy8JFiinaz81G2uV78Vn.jpeg'],
    ['Morae Linen Shirt','JEN-018','Shirts','64.00',12,'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p2-bKXe7GzbqSg8pBeu9njoqWY6gogYTE.jpeg'],
    ['Mavi Everyday Vest','JEN-021','Layers','52.00',4,'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p6-MiYdjEbPC5Ynypr1LxEy1MPx7WOAqm.jpeg'],
    ['Mateo Linen Set','JEN-029','Sets','72.00',26,'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p1-gNTe7AjB41fmcwu5iEqE7tyngDzrij.jpeg'],
    ['Monia Abaya','JEN-031','Abayas','96.00',18,'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p3-DOEyhplGfh9ditJZGqqxVCAdxtGVIr.jpeg'],
    ['Maeve Stripe Shirt','JEN-032','Shirts','58.00',21,'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p5-7D9r7D7kreqBphV2iD0PT8hGWdUGsn.jpeg'],
  ] as const
  for (const [productName, sku, category, price, stock, imageUrl] of seed) {
    await pool.query('INSERT INTO store_products (id, "userId", name, sku, category, price, stock, image_url) VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7)', [result.user.id, productName, sku, category, price, stock, imageUrl])
  }
  const responseHeaders = new Headers()
  const cookie = authResponse.headers.get('set-cookie')
  if (cookie) responseHeaders.set('set-cookie', cookie)
  return NextResponse.json({ ok: true }, { headers: responseHeaders })
}
