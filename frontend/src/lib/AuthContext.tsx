import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { apiFetch } from './api'

export interface User {
  id: number
  email: string
  name: string
  avatarPath: string | null
  birthDate: string | null
  isCoach: boolean
  isAthlete: boolean
  activeRole: 'coach' | 'athlete'
  darkMode: boolean
  parentConsentAt: string | null
  healthDataConsentAt: string | null
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  setUser: (user: User | null) => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = async () => {
    const { user } = await apiFetch<{ user: User | null }>('/auth/me')
    setUser(user)
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false))
  }, [])

  return <AuthContext.Provider value={{ user, loading, setUser, refresh }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (ctx === null) {
    throw new Error('useAuth moet binnen AuthProvider gebruikt worden')
  }
  return ctx
}
