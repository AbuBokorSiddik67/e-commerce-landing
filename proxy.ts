import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const SESSION_COOKIES = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
]

const PUBLIC_ADMIN_PAGES = [
  '/admin/sign-in',
  '/admin/setup',
  '/admin/reset-password',
]

const PUBLIC_ADMIN_APIS = ['/api/admin/setup', '/api/admin/recover-password']

/**
 * Defense-in-depth gate for admin pages and admin APIs.
 *
 * This only checks for the presence of the session cookie so it can run fast
 * and close to the edge. The real authorization (valid session + admin role +
 * per-user data scoping) still happens inside every page and route handler.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSessionCookie = SESSION_COOKIES.some((name) =>
    Boolean(request.cookies.get(name)?.value),
  )

  if (hasSessionCookie) return NextResponse.next()

  if (pathname.startsWith('/api/admin/')) {
    if (PUBLIC_ADMIN_APIS.includes(pathname)) return NextResponse.next()
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (PUBLIC_ADMIN_PAGES.includes(pathname)) return NextResponse.next()

  const signInUrl = request.nextUrl.clone()
  signInUrl.pathname = '/admin/sign-in'
  signInUrl.search = ''
  return NextResponse.redirect(signInUrl)
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
