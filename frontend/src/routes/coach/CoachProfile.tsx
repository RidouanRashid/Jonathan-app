import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'
import { CoachLayout } from './CoachLayout'
import { ProfielDesktop } from './ProfielDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface Profile {
  name: string
  clubName: string | null
  code: string
  visibility: 'iedereen' | 'eigen_club' | 'met_code'
  disciplines: string[]
  availableDisciplines: string[]
  notifications: { complaintAlerts: boolean; dailySummary: boolean }
}

const VISIBILITY_LABEL: Record<Profile['visibility'], string> = {
  iedereen: 'Iedereen',
  eigen_club: 'Eigen club',
  met_code: 'Met code',
}

// Figma 3.11 "Profiel coach" (node 159:1324).
export function CoachProfile() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    apiFetch<Profile>('/coach/profile').then(setProfile)
  }, [])

  async function update(patch: Record<string, unknown>) {
    await apiFetch('/coach/profile', { method: 'PUT', body: JSON.stringify(patch) })
    setProfile((p) => (p ? { ...p, ...('disciplines' in patch ? { disciplines: patch.disciplines as string[] } : {}), ...('visibility' in patch ? { visibility: patch.visibility as Profile['visibility'] } : {}) } : p))
  }

  if (!profile) return null

  if (isDesktop) {
    return (
      <CoachLayout>
        <ProfielDesktop navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Profiel" subtitle={`${profile.name} · ${profile.clubName ?? ''}`} onBack={() => navigate(-1)} />

      <div className="mt-4 rounded-lg bg-card p-4">
        <p className="text-xs text-muted">Atleten vinden je hiermee, ook als je niet zoekbaar bent</p>
        <div className="mt-2 flex items-center justify-between">
          <p className="font-heading text-xl font-bold">{profile.code}</p>
          <Button
            variant="outline"
            onClick={() => navigator.clipboard.writeText(profile.code)}
          >
            Delen
          </Button>
        </div>
      </div>

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">WIE KAN JOU VINDEN?</p>
        <div className="mt-2 flex overflow-hidden rounded-lg border border-line">
          {(Object.keys(VISIBILITY_LABEL) as Array<Profile['visibility']>).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => update({ visibility: v })}
              className={`flex-1 py-2 text-sm font-semibold ${profile.visibility === v ? 'bg-ink text-white' : 'bg-white text-ink'}`}
            >
              {VISIBILITY_LABEL[v]}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">SPECIALISATIES (OPTIONEEL)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {profile.availableDisciplines.map((d) => {
            const selected = profile.disciplines.includes(d)
            return (
              <Chip
                key={d}
                label={d}
                selected={selected}
                onClick={() => update({ disciplines: selected ? profile.disciplines.filter((x) => x !== d) : [...profile.disciplines, d] })}
              />
            )
          })}
        </div>
      </section>

      <section className="mt-6 rounded-lg bg-card p-4">
        <p className="mb-2 text-xs font-semibold text-muted">MELDINGEN</p>
        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm">Klacht van een atleet</span>
            <span className="block text-xs text-muted">Direct</span>
          </span>
          <input
            type="checkbox"
            checked={profile.notifications.complaintAlerts}
            onChange={(e) => {
              update({ complaint_alerts: e.target.checked })
              setProfile({ ...profile, notifications: { ...profile.notifications, complaintAlerts: e.target.checked } })
            }}
            className="h-5 w-5 accent-ink"
          />
        </label>
        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm">Samenvatting van de dag</span>
            <span className="block text-xs text-muted">Om 21:30: wie heeft ingevuld</span>
          </span>
          <input
            type="checkbox"
            checked={profile.notifications.dailySummary}
            onChange={(e) => {
              update({ daily_summary: e.target.checked })
              setProfile({ ...profile, notifications: { ...profile.notifications, dailySummary: e.target.checked } })
            }}
            className="h-5 w-5 accent-ink"
          />
        </label>
      </section>

      <div className="mt-6 flex flex-col divide-y divide-divider rounded-lg bg-card">
        <button type="button" onClick={() => navigate('/groep/0/uitnodigen')} className="p-3 text-left font-semibold">
          Atleten uitnodigen
        </button>
        <button type="button" onClick={() => navigate('/privacy')} className="p-3 text-left font-semibold">
          Privacy &amp; account
        </button>
        <button type="button" onClick={() => navigate('/beveiliging')} className="p-3 text-left">
          <span className="block font-semibold">Inloggen &amp; beveiliging</span>
          <span className="block text-xs text-muted">Wachtwoord, tweestapsverificatie</span>
        </button>
        {user?.clubName && (
          <button type="button" onClick={() => navigate('/clubbeheer')} className="p-3 text-left">
            <span className="block font-semibold">Clubbeheer</span>
            <span className="block text-xs text-muted">Coaches goedkeuren, uitnodigingslink</span>
          </button>
        )}
        <button type="button" onClick={() => navigate('/help')} className="p-3 text-left font-semibold">
          Help &amp; contact
        </button>
        {user?.isAthlete && (
          <button
            type="button"
            onClick={async () => {
              await apiFetch('/profile/switch-role', { method: 'POST', body: JSON.stringify({ role: 'athlete' }) })
              setUser({ ...user, activeRole: 'athlete' })
              navigate('/vandaag')
            }}
            className="p-3 text-left font-semibold"
          >
            Wissel naar atleet
          </button>
        )}
      </div>

      <Button
        variant="outline"
        className="mt-6 w-full"
        onClick={async () => {
          await apiFetch('/auth/logout', { method: 'POST' })
          setUser(null)
          navigate('/welkom')
        }}
      >
        Uitloggen
      </Button>
    </div>
  )
}
