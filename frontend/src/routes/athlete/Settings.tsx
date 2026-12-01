import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'

type ThemePreference = 'licht' | 'donker' | 'systeem'

interface Settings {
  afterTraining: boolean
  eveningReminder: boolean
  newSchedule: boolean
  calendarSyncEnabled: boolean
  faceIdEnabled: boolean
  themePreference: ThemePreference
}

function Toggle({ label, subtext, checked, onChange }: { label: string; subtext: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between p-3">
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-xs text-muted">{subtext}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-ink" />
    </label>
  )
}

// Figma 5.22 "Instellingen" (node 188:1546).
export function Settings() {
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [settings, setSettings] = useState<Settings | null>(null)

  useEffect(() => {
    apiFetch<Settings>('/athlete/settings').then(setSettings)
  }, [])

  async function update(patch: Partial<Record<string, boolean | string>>) {
    const res = await apiFetch<Settings>('/athlete/settings', { method: 'PUT', body: JSON.stringify(patch) })
    setSettings(res)
    // `theme_preference` leeft ook op het globale user-object (AuthContext bepaalt daarmee de
    // `dark`-class op <html>) — zonder deze refresh blijft dat stil tot de volgende /auth/me.
    if ('theme_preference' in patch) {
      await refresh()
    }
  }

  if (!settings) return null

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Instellingen" onBack={() => navigate(-1)} />

      <p className="mt-4 text-xs font-semibold text-muted">MELDINGEN</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
        <Toggle
          label="Afronden via melding"
          subtext='"Ging goed / Niet alles" na elke training'
          checked={settings.afterTraining}
          onChange={(v) => update({ after_training: v })}
        />
        <Toggle
          label="Herinnering om 21:00"
          subtext="Als je nog niet hebt afgerond"
          checked={settings.eveningReminder}
          onChange={(v) => update({ reminder_21h: v })}
        />
        <Toggle
          label="Nieuw schema"
          subtext="Zodra je coach publiceert"
          checked={settings.newSchedule}
          onChange={(v) => update({ new_schedule: v })}
        />
      </div>

      <p className="mt-6 text-xs font-semibold text-muted">AGENDA</p>
      <div className="mt-2 rounded-lg bg-card">
        <Toggle
          label="Trainingen in je agenda"
          subtext="Apple Agenda · wordt vanzelf bijgewerkt"
          checked={settings.calendarSyncEnabled}
          onChange={(v) => update({ calendar_sync_enabled: v })}
        />
      </div>

      <p className="mt-6 text-xs font-semibold text-muted">WEERGAVE</p>
      <div className="mt-2 flex overflow-hidden rounded-lg border border-line">
        {(['licht', 'donker', 'systeem'] as const).map((pref) => (
          <button
            key={pref}
            type="button"
            onClick={() => update({ theme_preference: pref })}
            className={`flex-1 py-2 text-sm font-semibold capitalize ${
              settings.themePreference === pref ? 'bg-ink text-white' : 'bg-white text-ink'
            }`}
          >
            {pref}
          </button>
        ))}
      </div>
      {/* Volledige dark-mode-theming (4.16) is tot nu toe alleen voor Vandaag.tsx uitgevoerd,
          zie docs/screens.md — overige schermen volgen nog in de retrofit-taak. */}
      <button type="button" onClick={() => navigate('/vandaag')} className="mt-2 block text-sm font-semibold text-accent-text">
        Bekijk de donkere modus →
      </button>

      <p className="mt-6 text-xs font-semibold text-muted">BEVEILIGING</p>
      <div className="mt-2 rounded-lg bg-card">
        <Toggle
          label="Openen met Face ID"
          subtext="Geen wachtwoord meer nodig"
          checked={settings.faceIdEnabled}
          onChange={(v) => update({ face_id_enabled: v })}
        />
      </div>
    </div>
  )
}
