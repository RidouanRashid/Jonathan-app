import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { HealthConsentDesktop } from './HealthConsentDesktop'

// Figma 1.7 "Toestemming klachtgegevens" (node 183:1255), stap 3 van 4.
const ROWS: Array<[string, string]> = [
  ['Wie ziet het', 'Alleen jouw coach of coaches'],
  ['Waarvoor', 'Om je training aan te passen'],
  ['Hoe lang', 'Tot je het verwijdert of je account opzegt'],
  ['Intrekken', 'Kan altijd in Privacy & account'],
]

export function HealthConsent() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [submitting, setSubmitting] = useState(false)

  if (isDesktop) {
    return <HealthConsentDesktop navigate={navigate} />
  }

  async function respond(granted: boolean) {
    setSubmitting(true)
    try {
      await apiFetch('/onboarding/consent/health', { method: 'POST', body: JSON.stringify({ granted }) })
      navigate('/onboarding/meldingen')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Toestemming" subtitle="Atleet · stap 3 van 4" onBack={() => navigate(-1)} />

      <div className="mt-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-2xl text-accent">
        🛡
      </div>
      <h1 className="mt-4 text-center font-heading text-xl font-bold">Jouw klachten en blessures</h1>
      <p className="mt-2 text-center text-sm text-muted">
        Meld je een klacht, dan slaan we die op. Dat zijn gezondheidsgegevens, daarom vragen we apart toestemming.
      </p>

      <div className="mt-4 divide-y divide-divider rounded-lg bg-card p-4">
        {ROWS.map(([label, value]) => (
          <div key={label} className="py-2 text-sm">
            <p className="font-semibold text-ink">{label}</p>
            <p className="text-muted">{value}</p>
          </div>
        ))}
      </div>

      <label className="mt-4 flex items-start gap-2 text-sm text-ink">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-accent bg-accent text-xs text-white">
          ✓
        </span>
        Ik geef toestemming om mijn klachten op te slaan
      </label>

      <Button variant="primary" disabled={submitting} onClick={() => respond(true)} className="mt-6 w-full">
        Akkoord
      </Button>
      <button
        type="button"
        disabled={submitting}
        onClick={() => respond(false)}
        className="mt-3 w-full text-center text-sm text-muted"
      >
        Liever niet: dan kun je geen klachten melden
      </button>
    </div>
  )
}
