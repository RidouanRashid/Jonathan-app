import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'
import { AthleteLayout } from './AthleteLayout'
import { AthleteProfielDesktop } from './AthleteProfielDesktop'
import { CoachUnlinkDialog } from './CoachUnlinkDialog'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface Coach {
  id: number
  name: string
  disciplines: string[]
  since: string
}
interface Profile {
  name: string
  discipline: string | null
  coaches: Coach[]
}

// Figma 5.13 "Profiel" (node 14:1072).
export function AthleteProfile() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [unlinkTarget, setUnlinkTarget] = useState<Coach | null>(null)

  useEffect(() => {
    apiFetch<Profile>('/athlete/profile').then(setProfile)
  }, [])

  if (!profile) return null

  if (isDesktop) {
    return (
      <AthleteLayout>
        <AthleteProfielDesktop navigate={navigate} />
      </AthleteLayout>
    )
  }

  return (
    <AthleteLayout>
      <div className="px-6 pt-12 text-ink">
        <TopBar title="Profiel" subtitle="Account" />

        <div className="mt-4 flex items-center gap-3 rounded-lg bg-card p-4">
          <Avatar name={profile.name} size={56} />
          <span className="flex-1">
            <span className="block text-[17px] font-bold">{profile.name}</span>
            <span className="block text-sm text-muted">{profile.discipline ?? '—'}</span>
          </span>
        </div>

        <p className="mt-6 text-xs font-semibold text-muted">MIJN COACHES</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          {profile.coaches.map((c) => (
            <button key={c.id} type="button" onClick={() => setUnlinkTarget(c)} className="flex w-full items-center gap-3 p-3 text-left">
              <Avatar name={c.name} size={36} />
              <span className="flex-1">
                <span className="block font-semibold">{c.name}</span>
                <span className="block text-xs text-muted">
                  {c.disciplines.join(' + ')} · gekoppeld sinds {new Date(c.since).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}
                </span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
          <button type="button" onClick={() => navigate('/coach-zoeken')} className="block w-full border border-dashed border-border p-3 text-left font-semibold">
            + Coach toevoegen
          </button>
        </div>

        <p className="mt-6 text-xs font-semibold text-muted">MEER</p>
        <div className="mt-2 flex flex-col divide-y divide-divider rounded-lg bg-card">
          <button type="button" onClick={() => navigate('/instellingen')} className="p-3 text-left">
            <span className="block font-semibold">Instellingen</span>
            <span className="block text-xs text-muted">Meldingen, agenda, weergave, Face ID</span>
          </button>
          <button type="button" onClick={() => navigate('/privacy')} className="p-3 text-left font-semibold">
            Privacy &amp; account
          </button>
          <button type="button" onClick={() => navigate('/beveiliging')} className="p-3 text-left">
            <span className="block font-semibold">Inloggen &amp; beveiliging</span>
            <span className="block text-xs text-muted">Wachtwoord, tweestapsverificatie</span>
          </button>
          <button type="button" onClick={() => navigate('/help')} className="p-3 text-left font-semibold">
            Help &amp; contact
          </button>
          {user?.isCoach && (
            <button
              type="button"
              onClick={async () => {
                await apiFetch('/profile/switch-role', { method: 'POST', body: JSON.stringify({ role: 'coach' }) })
                setUser({ ...user, activeRole: 'coach' })
                navigate('/overzicht')
              }}
              className="p-3 text-left font-semibold"
            >
              Wissel naar coach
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

      {unlinkTarget && (
        <CoachUnlinkDialog
          coach={unlinkTarget}
          onClose={() => setUnlinkTarget(null)}
          onUnlinked={() => {
            setProfile({ ...profile, coaches: profile.coaches.filter((c) => c.id !== unlinkTarget.id) })
            setUnlinkTarget(null)
          }}
        />
      )}
    </AthleteLayout>
  )
}
