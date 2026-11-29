
import { useEffect, useState } from 'react'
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
    getUser,
    setUser,
    setToken,
    type AuthUser,
} from './api'

import './App.css'

function RequireAdmin({
    user,
    children,
}: {
    user: AuthUser | null
    children: React.ReactNode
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
    const [user, setCurrentUser] = useState<AuthUser | null>(
        () => getUser()
    )

    const navigate = useNavigate()

    // Update navbar whenever authentication changes
    useEffect(() => {
        const updateUser = () => {
            setCurrentUser(getUser())
        }

        window.addEventListener('auth-change', updateUser)

        return () => {
            window.removeEventListener('auth-change', updateUser)
        }
    }, [])

    // Logout
    const handleLogout = () => {
        setToken(null)
        setUser(null)
        navigate('/search', { replace: true })
    }

    return (
        <div className="app">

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

                    {user?.role === 'admin' && (
                        <Link to="/admin/claims">
                            Admin
                        </Link>
                    )}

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
