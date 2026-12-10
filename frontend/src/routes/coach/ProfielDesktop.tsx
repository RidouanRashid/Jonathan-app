import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'

interface Profile {
  name: string
  email: string
  clubName: string | null
  notifications: { complaintAlerts: boolean; dailySummary: boolean }
}

function Field({ label, value, onChange }: { label: string; value: string; onChange?: (v: string) => void }) {
  return (
    <label className="flex w-full flex-col gap-1.5">
      <span className="text-xs font-semibold text-muted-2">{label}</span>
      {onChange ? (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full rounded-xl border border-line bg-card px-3.5 text-[15px]"
        />
      ) : (
        <span className="flex h-12 w-full items-center rounded-xl border border-line bg-bg px-3.5 text-[15px] text-ink-2">{value}</span>
      )}
    </label>
  )
}

function Toggle({ label, subtext, checked, onChange }: { label: string; subtext: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted">{subtext}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-9 accent-ink" />
    </div>
  )
}

// 8.25 "Profiel & instellingen" (node 203:3311): laptop/web legt Account/Meldingen/
// Privacy als 3 panelen naast elkaar neer i.p.v. 1 scrollende lijst — hergebruikt dezelfde
// /coach/profile-data als CoachProfile.tsx. Naam/e-mail blijven read-only (geen bestaande
// mutatie hiervoor — zie docs/screens.md), club is al wel bewerkbaar via de bestaande PUT.
// "Elk chatbericht"/"Koppelverzoeken" meldingen-toggles zijn niet gebouwd: geen bijbehorend
// veld in notification_settings bestaat voor deze twee, alleen complaint_alerts/
// daily_summary (de 2 die mobiel ook al had).
export function ProfielDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [club, setClub] = useState('')
  const [exported, setExported] = useState(false)

  useEffect(() => {
    apiFetch<Profile>('/coach/profile').then((res) => {
      setProfile(res)
      setClub(res.clubName ?? '')
    })
  }, [])

  async function update(patch: Record<string, unknown>) {
    await apiFetch('/coach/profile', { method: 'PUT', body: JSON.stringify(patch) })
  }

  if (!profile) return null

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">{profile.name}</p>
          <h1 className="font-heading text-[28px] font-bold">Profiel &amp; instellingen</h1>
        </div>
        {user?.isAthlete && (
          <Button
            variant="outline"
            onClick={async () => {
              await apiFetch('/profile/switch-role', { method: 'POST', body: JSON.stringify({ role: 'athlete' }) })
              setUser(user ? { ...user, activeRole: 'athlete' } : null)
              navigate('/vandaag')
            }}
          >
            Wissel naar atleet
          </Button>
        )}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Account</p>
          <Field label="Naam" value={profile.name} />
          <Field label="E-mail" value={profile.email} />
          <Field
            label="Club"
            value={club}
            onChange={(v) => {
              setClub(v)
              update({ club_name: v })
            }}
          />
          <Field label="Wachtwoord" value="••••••••••" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Meldingen</p>
          <Toggle
            label="Klachtmelding"
            subtext="Direct een melding als een atleet een klacht invult"
            checked={profile.notifications.complaintAlerts}
            onChange={(v) => {
              setProfile({ ...profile, notifications: { ...profile.notifications, complaintAlerts: v } })
              update({ complaint_alerts: v })
            }}
          />
          <Toggle
            label="Dagelijkse samenvatting"
            subtext="Om 21:00: wie heeft afgerond en wie niet"
            checked={profile.notifications.dailySummary}
            onChange={(v) => {
              setProfile({ ...profile, notifications: { ...profile.notifications, dailySummary: v } })
              update({ daily_summary: v })
            }}
          />
        </div>

        <div className="flex w-[360px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Privacy &amp; hulp</p>
          <button
            type="button"
            onClick={() => navigate('/privacy')}
            className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Privacyverklaring</span>
              <span className="block text-xs text-muted">Hoe de app met gegevens omgaat</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await apiFetch('/privacy/export', { method: 'POST' })
              setExported(true)
            }}
            className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Mijn gegevens downloaden</span>
              <span className="block text-xs text-muted">{exported ? 'Onderweg per e-mail · binnen 24 uur' : 'Alles als ZIP-bestand'}</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/beveiliging')}
            className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Inloggen &amp; beveiliging</span>
              <span className="block text-xs text-muted">Wachtwoord, tweestapsverificatie</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          {profile.clubName && (
            <button
              type="button"
              onClick={() => navigate('/clubbeheer')}
              className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">Clubbeheer</span>
                <span className="block text-xs text-muted">Coaches goedkeuren, uitnodigingslink</span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/help')}
            className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Help &amp; contact</span>
              <span className="block text-xs text-muted">Vragen en uitleg</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await apiFetch('/auth/logout', { method: 'POST' })
              setUser(null)
              navigate('/welkom')
            }}
            className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left"
          >
            <span className="flex-1 text-sm font-semibold">Uitloggen</span>
            <span aria-hidden="true">›</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/account/verwijderen')}
            className="mt-3 flex items-center gap-1.5 text-[13px] font-bold text-accent"
          >
            Account verwijderen ›
          </button>
        </div>
      </div>
    </div>
  )
}
