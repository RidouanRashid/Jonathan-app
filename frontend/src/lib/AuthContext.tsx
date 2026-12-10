import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { apiFetch } from './api'
import { initOfflineSync } from './offlineQueue'

export interface User {
  id: number
  email: string
  name: string
  avatarPath: string | null
  birthDate: string | null
  isCoach: boolean
  isAthlete: boolean
  activeRole: 'coach' | 'athlete'
  themePreference: 'licht' | 'donker' | 'systeem'
  parentConsentAt: string | null
  healthDataConsentAt: string | null
  clubName: string | null
  groupName: string | null
  twoFactorEnabled: boolean
  twoFactorSetupRequired: boolean
  passwordChangedAt: string | null
  isClubAdmin: boolean
  coachApprovalPending: boolean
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

  useEffect(() => initOfflineSync(), [])

  // 5.22 "Weergave" (Licht/Donker/Systeem, node 188:1546): past de `dark`-class toe op
  // <html>, waarmee Tailwind's `dark:`-varianten in aangepaste schermen (vooralsnog alleen
  // Vandaag.tsx/TabBarAthlete.tsx, zie docs/screens.md) geactiveerd worden. "Systeem" volgt
  // de OS-voorkeur en blijft meebewegen als die tijdens het gebruik wijzigt.
  useEffect(() => {
    const apply = (dark: boolean) => document.documentElement.classList.toggle('dark', dark)
    const pref = user?.themePreference ?? 'systeem'

    if (pref === 'licht') {
      apply(false)
      return
    }
    if (pref === 'donker') {
      apply(true)
      return
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    apply(media.matches)
    const onChange = (e: MediaQueryListEvent) => apply(e.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [user?.themePreference])

  return <AuthContext.Provider value={{ user, loading, setUser, refresh }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (ctx === null) {
    throw new Error('useAuth moet binnen AuthProvider gebruikt worden')
  }
  return ctx
}
