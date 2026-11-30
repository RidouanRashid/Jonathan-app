import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'

interface PrivacySettings {
  storeComplaints: boolean
  parentEmail: string | null
  parentConsentAt: string | null
}

// Figma 5.20 "Privacy & account" (node 188:1482) — atleet-kant.
export function AthletePrivacy() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [settings, setSettings] = useState<PrivacySettings | null>(null)

  useEffect(() => {
    apiFetch<PrivacySettings>('/privacy-settings').then(setSettings)
  }, [])

  if (!settings) return null

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Privacy & account" subtitle={user?.name} onBack={() => navigate(-1)} />

      <section className="mt-4">
        <p className="text-xs font-semibold text-muted">JOUW GEGEVENS</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          <button type="button" onClick={() => navigate('/privacy/mijn-gegevens')} className="block w-full p-3 text-left">
            <span className="block font-semibold">Mijn gegevens bekijken</span>
            <span className="block text-xs text-muted">Wat de app over je bewaart</span>
          </button>
          <button type="button" onClick={() => apiFetch('/privacy/export', { method: 'POST' })} className="block w-full p-3 text-left">
            <span className="block font-semibold">Gegevens downloaden</span>
            <span className="block text-xs text-muted">Alles als bestand, binnen 24 uur per mail</span>
          </button>
        </div>
      </section>

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">TOESTEMMINGEN</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          <label className="flex items-center justify-between p-3">
            <span>
              <span className="block font-semibold">Opslaan van mijn klachten</span>
              <span className="block text-xs text-muted">Uitzetten: je coach ziet je klachten niet meer</span>
            </span>
            <input
              type="checkbox"
              checked={settings.storeComplaints}
              onChange={async (e) => {
                const storeComplaints = e.target.checked
                setSettings({ ...settings, storeComplaints })
                await apiFetch('/privacy-settings', { method: 'PUT', body: JSON.stringify({ store_complaints: storeComplaints }) })
              }}
              className="h-5 w-5 accent-ink"
            />
          </label>
          {settings.parentEmail && (
            <div className="p-3">
              <span className="block font-semibold">Ouder of verzorger</span>
              <span className="block text-xs text-muted">Toestemming gegeven door {settings.parentEmail}</span>
            </div>
          )}
        </div>
      </section>

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">ACCOUNT</p>
        <button type="button" onClick={() => navigate('/account/verwijderen')} className="mt-2 block w-full rounded-lg bg-card p-3 text-left">
          <span className="block font-semibold text-accent">Account verwijderen</span>
          <span className="block text-xs text-muted">Al je gegevens worden binnen 30 dagen gewist</span>
        </button>
      </section>
    </div>
  )
}
