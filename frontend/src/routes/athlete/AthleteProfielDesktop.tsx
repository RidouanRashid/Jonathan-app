import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'
import { CoachUnlinkDialog } from './CoachUnlinkDialog'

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
type ThemePreference = 'licht' | 'donker' | 'systeem'
interface AthleteSettings {
  afterTraining: boolean
  eveningReminder: boolean
  newSchedule: boolean
  calendarSyncEnabled: boolean
  faceIdEnabled: boolean
  themePreference: ThemePreference
}
interface PrivacySettings {
  storeComplaints: boolean
  parentEmail: string | null
  parentConsentAt: string | null
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="flex w-full flex-col gap-1.5">
      <span className="text-xs font-semibold text-muted-2">{label}</span>
      <span className="flex h-12 w-full items-center rounded-xl border border-line bg-bg px-3.5 text-[15px] text-ink-2">{value}</span>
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

// 9.21 "Profiel & instellingen" (node 205:2692): laptop/web legt Account/Meldingen &
// weergave/Privacy & hulp als 3 panelen naast elkaar neer, zelfde opzet als de coach-kant
// ProfielDesktop.tsx (8.25) — hergebruikt /athlete/profile, /athlete/settings en
// /privacy-settings. Naam/e-mail/hoofdonderdeel blijven read-only (geen bestaande mutatie,
// ook niet mobiel). Figma's "Voor de training" (1 uur vooraf) en "Chatberichten"-toggles
// zijn niet gebouwd: geen bijbehorend veld in notification_settings bestaat hiervoor,
// alleen de 5 die mobiel ook al had (after_training/reminder_21h/new_schedule/
// calendar_sync_enabled/face_id_enabled). Figma's "Wie ziet wat?"-rij is dezelfde
// informatie als de bestaande "Opslaan van mijn klachten"-toggle, dus niet apart herhaald.
export function AthleteProfielDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const { user, setUser, refresh } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [settings, setSettings] = useState<AthleteSettings | null>(null)
  const [privacy, setPrivacy] = useState<PrivacySettings | null>(null)
  const [exported, setExported] = useState(false)
  const [unlinkTarget, setUnlinkTarget] = useState<Coach | null>(null)

  useEffect(() => {
    apiFetch<Profile>('/athlete/profile').then(setProfile)
    apiFetch<AthleteSettings>('/athlete/settings').then(setSettings)
    apiFetch<PrivacySettings>('/privacy-settings').then(setPrivacy)
  }, [])

  async function updateSettings(patch: Partial<Record<string, boolean | string>>) {
    const res = await apiFetch<AthleteSettings>('/athlete/settings', { method: 'PUT', body: JSON.stringify(patch) })
    setSettings(res)
    if ('theme_preference' in patch) await refresh()
  }

  if (!profile || !settings || !privacy) return null

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">
            {profile.name}
            {profile.discipline ? ` · ${profile.discipline}` : ''}
          </p>
          <h1 className="font-heading text-[28px] font-bold">Profiel &amp; instellingen</h1>
        </div>
        {user?.isCoach && (
          <Button
            variant="outline"
            onClick={async () => {
              await apiFetch('/profile/switch-role', { method: 'POST', body: JSON.stringify({ role: 'coach' }) })
              setUser(user ? { ...user, activeRole: 'coach' } : null)
              navigate('/overzicht')
            }}
          >
            Wissel naar coach
          </Button>
        )}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Account</p>
          <Field label="Naam" value={profile.name} />
          <Field label="Hoofdonderdeel" value={profile.discipline ?? '—'} />

          <p className="mt-2 text-xs font-bold uppercase tracking-wide text-muted">Mijn coaches</p>
          {profile.coaches.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setUnlinkTarget(c)}
              className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0 first:pt-0"
            >
              <Avatar name={c.name} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{c.name}</span>
                <span className="block text-xs text-muted">{c.disciplines.join(' + ')}</span>
              </span>
            </button>
          ))}
          <button type="button" onClick={() => navigate('/coach-zoeken')} className="flex min-h-9 items-center gap-1.5 text-[13px] font-bold text-accent">
            Coach toevoegen of uitnodigen ›
          </button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Meldingen &amp; weergave</p>
          <Toggle
            label="&quot;Hoe ging het?&quot;"
            subtext="Direct na de training"
            checked={settings.afterTraining}
            onChange={(v) => updateSettings({ after_training: v })}
          />
          <Toggle
            label="Nog niet ingevuld"
            subtext="Om 21:00 één herinnering"
            checked={settings.eveningReminder}
            onChange={(v) => updateSettings({ reminder_21h: v })}
          />
          <Toggle
            label="Nieuw schema"
            subtext="Zodra je coach publiceert"
            checked={settings.newSchedule}
            onChange={(v) => updateSettings({ new_schedule: v })}
          />
          <Toggle
            label="Trainingen in je agenda"
            subtext="Apple Agenda · wordt vanzelf bijgewerkt"
            checked={settings.calendarSyncEnabled}
            onChange={(v) => updateSettings({ calendar_sync_enabled: v })}
          />
          <Toggle
            label="Openen met Face ID"
            subtext="Geldt voor de mobiele app"
            checked={settings.faceIdEnabled}
            onChange={(v) => updateSettings({ face_id_enabled: v })}
          />
          <p className="mt-2 text-xs font-bold text-muted">Weergave</p>
          <div className="mt-1.5 flex overflow-hidden rounded-lg border border-line">
            {(['licht', 'donker', 'systeem'] as const).map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => updateSettings({ theme_preference: pref })}
                className={`flex-1 py-2 text-sm font-semibold capitalize ${settings.themePreference === pref ? 'bg-ink text-white' : 'bg-card text-ink'}`}
              >
                {pref}
              </button>
            ))}
          </div>
        </div>

        <div className="flex w-[360px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Privacy &amp; hulp</p>
          <div className="flex items-center gap-2.5 border-t border-divider py-[11px] first:border-t-0">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Opslaan van mijn klachten</span>
              <span className="block text-xs text-muted">Uitzetten: je coach ziet je klachten niet meer</span>
            </span>
            <input
              type="checkbox"
              checked={privacy.storeComplaints}
              onChange={async (e) => {
                const storeComplaints = e.target.checked
                setPrivacy({ ...privacy, storeComplaints })
                await apiFetch('/privacy-settings', { method: 'PUT', body: JSON.stringify({ store_complaints: storeComplaints }) })
              }}
              className="h-5 w-5 accent-ink"
            />
          </div>
          {privacy.parentEmail && (
            <div className="border-t border-divider py-[11px]">
              <p className="text-sm font-semibold">Toestemming klachtgegevens</p>
              <p className="text-xs text-muted">Gegeven door {privacy.parentEmail}</p>
            </div>
          )}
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
          <button type="button" onClick={() => navigate('/beveiliging')} className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Inloggen &amp; beveiliging</span>
              <span className="block text-xs text-muted">Wachtwoord, tweestapsverificatie</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
          <button type="button" onClick={() => navigate('/help')} className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left">
            <span className="flex-1 text-sm font-semibold">Help &amp; contact</span>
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
          <button type="button" onClick={() => navigate('/account/verwijderen')} className="mt-3 flex items-center gap-1.5 text-[13px] font-bold text-accent">
            Account verwijderen ›
          </button>
        </div>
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
    </div>
  )
}
