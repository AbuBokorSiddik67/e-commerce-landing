'use client'

import { useState } from 'react'

export function AdminPasswordRecovery() {
  const [email, setEmail] = useState('')
  const [setupToken, setSetupToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [pending, setPending] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setPending(true)
    try {
      const response = await fetch('/api/admin/recover-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, setupToken, password }),
      })
      if (!response.ok) {
        setError('We couldn’t verify those details. Check them and try again.')
        return
      }
      setSuccess(true)
    } catch {
      setError('We couldn’t reach the server. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-page">
      <a href="/" className="auth-wordmark">RADO-FASHION</a>
      <section className="auth-card" aria-labelledby="recovery-title">
        <p className="eyebrow admin-eyebrow">ACCOUNT RECOVERY</p>
        <h1 id="recovery-title">Choose a new password.</h1>
        <p className="auth-intro">Enter your configured admin email and the private studio setup token to reset your password.</p>
        {success ? (
          <div role="status">
            <p className="auth-success">Your password has been updated. You can now sign in with your new password.</p>
            <a className="button-dark auth-submit auth-action-link" href="/admin/sign-in">Return to sign in</a>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label className="admin-field">Admin email<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label className="admin-field">Studio setup token<input type="password" autoComplete="off" required value={setupToken} onChange={(event) => setSetupToken(event.target.value)} /><small>This is the existing STORE_ADMIN_SETUP_TOKEN. It is checked securely and never displayed.</small></label>
            <label className="admin-field">New password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /><small>Use at least 12 characters.</small></label>
            <label className="admin-field">Confirm new password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="button-dark auth-submit" disabled={pending}>{pending ? 'Updating password…' : 'Reset password'}</button>
          </form>
        )}
        <a className="auth-back" href="/admin/sign-in">Back to sign in <span>→</span></a>
      </section>
    </main>
  )
}
