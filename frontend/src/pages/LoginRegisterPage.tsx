
import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'

import {
  api,
  setToken,
  setUser,
  type AuthUser,
} from '../api'

type AuthResponse = {
  token: string
  user: AuthUser
}

function LoginRegisterPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const navigate = useNavigate()

  const switchMode = (newMode: 'login' | 'register') => {
    setMode(newMode)
    setError(null)
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    if (mode === 'register' && password !== confirm) {
      setError('Passwords do not match')
      return
    }

    setSubmitting(true)

    try {
      const path =
        mode === 'login' ? '/auth/login' : '/auth/register'

      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, password }

      const res = await api<AuthResponse>(path, {
        method: 'POST',
        body: JSON.stringify(body),
      })

      // Save authentication token
      setToken(res.token)

      // Save authenticated user information
      // This also notifies App.tsx through auth-change
      setUser(res.user)

      // Redirect according to the user's role
      if (res.user.role === 'admin') {
        navigate('/admin/claims', { replace: true })
      } else {
        navigate('/search', { replace: true })
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">

        <div className="auth-header">
          <h1>Search&Find</h1>
          <p>
            {mode === 'login'
              ? 'Log in to manage your lost and found activity.'
              : 'Create your Search&Find account.'}
          </p>
          <p>
            Browse items without signing in. Register or log in to report or
            claim items.
          </p>
          {mode === 'register' && (
            <p>
              Students, staff, and campus visitors can register using a
              personal email address.
            </p>
          )}
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={
              mode === 'login'
                ? 'auth-tab active'
                : 'auth-tab'
            }
            onClick={() => switchMode('login')}
          >
            Log In
          </button>

          <button
            type="button"
            className={
              mode === 'register'
                ? 'auth-tab active'
                : 'auth-tab'
            }
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit}>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="confirm-password">
                Confirm Password
              </label>
              <input
                id="confirm-password"
                type="password"
                placeholder="Confirm your password"
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="submit-button auth-submit"
            disabled={submitting}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Log In'
                : 'Create Account'}
          </button>

        </form>

        <Link to="/search" className="auth-back-link">
          Continue as visitor
        </Link>

      </div>
    </main>
  )
}

export default LoginRegisterPage
