'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function AdminSetup() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [setupToken, setSetupToken] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const response = await fetch('/api/admin/setup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, email, password, setupToken }) })
      const result = await response.json()
      if (!response.ok) { setError(result.error || 'Setup could not be completed.'); return }
      router.replace('/admin')
      router.refresh()
    } catch {
      setError('We couldn’t reach the server. Please try again.')
    } finally {
      setPending(false)
    }
  }
  return <main className="auth-page"><a href="/" className="auth-wordmark">RADO-FASHION</a><section className="auth-card"><p className="eyebrow admin-eyebrow">A PRIVATE FIRST STEP</p><h1>Set up your studio.</h1><p className="auth-intro">Create the first administrator account for your store. This invitation can only be used once.</p><form onSubmit={submit}><label className="admin-field">Your name<input autoComplete="name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label><label className="admin-field">Admin email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><label className="admin-field">Password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /><small>Use at least 12 characters.</small></label><label className="admin-field">One-time setup token<input type="password" autoComplete="off" required value={setupToken} onChange={(event) => setSetupToken(event.target.value)} /><small>Enter the value configured in STORE_ADMIN_SETUP_TOKEN.</small></label>{error && <p className="auth-error" role="alert">{error}</p>}<button className="button-dark auth-submit" disabled={pending}>{pending ? 'Creating your studio…' : 'Create admin account'}</button></form><a className="auth-back" href="/">Return to the storefront <span>→</span></a></section></main>
}
