'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

export function AdminSignIn() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    const result = await authClient.signIn.email({ email, password })
    setPending(false)
    if (result.error) { setError('We couldn’t sign you in with those details.'); return }
    router.replace('/admin')
    router.refresh()
  }
  return <main className="auth-page"><a href="/" className="auth-wordmark">RADO-FASHION</a><section className="auth-card"><p className="eyebrow admin-eyebrow">THE STUDIO</p><h1>Welcome back.</h1><p className="auth-intro">Sign in to manage your store.</p><form onSubmit={submit}><label className="admin-field">Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><label className="admin-field">Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>{error && <p className="auth-error" role="alert">{error}</p>}<button className="button-dark auth-submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in to your studio'}</button></form><a className="auth-recovery-link" href="/admin/reset-password">Forgot your password?</a><a className="auth-back" href="/">Return to the storefront <span>→</span></a></section></main>
}
