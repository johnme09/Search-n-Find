//needs change for hosting
const BASE = 'http://localhost:4000/api'
const API_ORIGIN = BASE.replace(/\/api$/, '')

export function photoUrl(path?: string | null): string | null {
    if (!path) return null
    return path.startsWith('http') ? path : `${API_ORIGIN}${path}`
}

// Authenticated user type
export type AuthUser = {
    id: string
    name: string
    email: string
    role: 'user' | 'admin'
}

// Retrieve authentication token
export function getToken(): string | null {
    return localStorage.getItem('token')
}

// Save or remove authentication token
export function setToken(token: string | null) {
    if (token) {
        localStorage.setItem('token', token)
    } else {
        localStorage.removeItem('token')
    }
}

// Retrieve currently logged-in user
export function getUser(): AuthUser | null {
    const storedUser = localStorage.getItem('user')

    if (!storedUser || !getToken()) {
        return null
    }

    try {
        return JSON.parse(storedUser) as AuthUser
    } catch {
        localStorage.removeItem('user')
        return null
    }
}

// Save or remove user information
export function setUser(user: AuthUser | null) {
    if (user) {
        localStorage.setItem('user', JSON.stringify(user))
    } else {
        localStorage.removeItem('user')
    }

    // Notify the application that authentication has changed
    window.dispatchEvent(new Event('auth-change'))
}

// API request handler
export async function api<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    const token = getToken()
    const isFormData = options.body instanceof FormData

    const res = await fetch(`${BASE}${path}`, {
        ...options,
        headers: {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    })

    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
        throw new Error(
            (data as { error?: string }).error ?? `HTTP ${res.status}`,
        )
    }

    return data as T
}

// Item type
export type Item = {
    id: string
    name: string
    category: string
    location: string
    status: 'Lost' | 'Found'
    lifecycle:
    | 'Active'
    | 'Claim Requested'
    | 'Claim Approved'
    | 'Returned'
    | 'Closed'
    date: string
    description?: string
    photoUrl?: string | null
    userId?: string
}

// Report activity type
export type ReportActivity = {
    id: string
    name: string
    category: string
    location: string
    status: 'Lost' | 'Found'
    lifecycle: string
    date: string
    photoUrl?: string | null
}

// Claim activity type
export type ClaimActivity = {
    id: string
    itemId: string
    name: string
    category: string
    location: string
    status: 'Lost' | 'Found'
    date: string
    claimStatus: 'Pending' | 'Approved' | 'Denied'
    adminNote?: string | null
}

// Admin claim type
export type AdminClaim = {
    id: string
    itemId: string
    itemName: string
    itemStatusType: 'Lost' | 'Found'
    lifecycle: string
    claimant: string
    description: string
    status: 'Pending' | 'Approved' | 'Denied'
    date: string
    decidedAt: string | null
    adminNote?: string | null
}

// Claim history type
export type HistoryEntry = {
    id: string
    claimant: string
    status: string
    decisionDate: string
    note: string
}
