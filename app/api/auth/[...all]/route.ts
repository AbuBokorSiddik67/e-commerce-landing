import { toNextJsHandler } from 'better-auth/next-js'
import { auth } from '@/lib/auth'

const handlers = toNextJsHandler(auth)

function isBlockedPublicSignup(request: Request) {
  return new URL(request.url).pathname.endsWith('/sign-up/email')
}

export async function GET(request: Request) {
  if (isBlockedPublicSignup(request)) return Response.json({ message: 'Public registration is disabled.' }, { status: 403 })
  return handlers.GET(request)
}

export async function POST(request: Request) {
  if (isBlockedPublicSignup(request)) return Response.json({ message: 'Public registration is disabled.' }, { status: 403 })
  return handlers.POST(request)
}
