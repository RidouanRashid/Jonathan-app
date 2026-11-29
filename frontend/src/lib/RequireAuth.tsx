import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

export function RequireCoach({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user || !user.isCoach) return <Navigate to="/inloggen" replace />
  return <>{children}</>
}

export function RequireAthlete({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user || !user.isAthlete) return <Navigate to="/inloggen" replace />
  return <>{children}</>
}
