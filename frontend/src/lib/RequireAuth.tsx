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

// Voor account-brede schermen (profiel/privacy/help) die zowel coach als atleet kunnen
// bekijken — de inhoud zelf kiest op basis van user.activeRole, niet de guard.
export function RequireUser({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/inloggen" replace />
  return <>{children}</>
}
