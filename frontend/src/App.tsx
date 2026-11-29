import { useEffect, useState, type ReactNode } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
} from 'react-router-dom'

import SearchPage from './pages/SearchPage'
import ItemDetailPage from './pages/ItemDetailPage'
import ReportItemPage from './pages/ReportItemPage'
import MyActivityPage from './pages/MyActivityPage'
import LoginRegisterPage from './pages/LoginRegisterPage'
import AdminClaimReviewPage from './pages/AdminClaimReviewPage'

import {
  api,
  getToken,
  getUser,
  setToken,
  setUser,
  type AuthUser,
} from './api'

import './App.css'

// Protect administrator routes
function RequireAdmin({
  user,
  children,
}: {
  user: AuthUser | null
  children: ReactNode
}) {
  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== 'admin') {
    return <Navigate to="/search" replace />
  }

  return <>{children}</>
}

function AppContent() {
  // Only trust a user after authentication has been verified
  const [user, setCurrentUser] = useState<AuthUser | null>(null)

  // Track whether a saved session is being checked
  const [checkingSession, setCheckingSession] = useState(
    () => Boolean(getToken())
  )

  const navigate = useNavigate()

  // Keep authentication state synchronized
  useEffect(() => {
    let mounted = true

    const updateUser = () => {
      if (mounted) {
        setCurrentUser(getUser())
      }
    }

    window.addEventListener('auth-change', updateUser)

    // Verify saved authentication with the backend
    const verifySession = async () => {
      const savedToken = getToken()

      if (!savedToken) {
        if (mounted) {
          setCurrentUser(null)
          setCheckingSession(false)
        }
        return
      }

      try {
        const response = await api<{ user: AuthUser }>('/auth/me')

        // Only update the session if the token hasn't changed
        if (mounted && getToken() === savedToken) {
          setUser(response.user)
        }
      } catch {
        // Clear an authentication session that cannot be verified
        if (mounted && getToken() === savedToken) {
          setToken(null)
          setUser(null)
        }
      } finally {
        if (mounted) {
          setCheckingSession(false)
        }
      }
    }

    void verifySession()

    return () => {
      mounted = false
      window.removeEventListener('auth-change', updateUser)
    }
  }, [])

  // Logout
  const handleLogout = () => {
    setToken(null)
    setUser(null)

    navigate('/search', { replace: true })
  }

  // Don't render protected routes until session verification finishes
  if (checkingSession) {
    return (
      <main className="auth-page">
        <p>Verifying your session...</p>
      </main>
    )
  }

  return (
    <div className="app">
      {/* Navigation */}
      <header className="navbar">
        <Link to="/search" className="logo">
          Search&Find
        </Link>

        <nav>
          <Link to="/search">
            Search
          </Link>

          <Link to="/report">
            Report Item
          </Link>

          <Link to="/activity">
            My Activity
          </Link>

          {/* Administrator-only link */}
          {user?.role === 'admin' && (
            <Link to="/admin/claims">
              Claim Review
            </Link>
          )}

          {/* User information and authentication controls */}
          {user ? (
            <>
              <span className="nav-user">
                {user.name}
              </span>

              <button
                type="button"
                className="login-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="login-button"
            >
              Login
            </Link>
          )}
        </nav>
      </header>

      {/* Application routes */}
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/search" replace />}
        />

        <Route
          path="/search"
          element={<SearchPage />}
        />

        <Route
          path="/items/:id"
          element={<ItemDetailPage />}
        />

        <Route
          path="/report"
          element={<ReportItemPage />}
        />

        <Route
          path="/activity"
          element={<MyActivityPage />}
        />

        <Route
          path="/login"
          element={<LoginRegisterPage />}
        />

        <Route
          path="/admin/claims"
          element={
            <RequireAdmin user={user}>
              <AdminClaimReviewPage />
            </RequireAdmin>
          }
        />
      </Routes>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

export default App