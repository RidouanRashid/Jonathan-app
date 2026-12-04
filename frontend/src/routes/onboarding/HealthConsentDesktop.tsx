import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { OnboardingCardLayout } from './OnboardingCardLayout'

const ROWS: Array<[string, string]> = [
  ['Wie ziet het', 'Alleen jouw coach of coaches'],
  ['Waarvoor', 'Om je training aan te passen'],
  ['Hoe lang', 'Tot je het verwijdert of je account opzegt'],
  ['Intrekken', 'Kan altijd in Privacy & account'],
]

// 9.2 "Toestemming klachtgegevens" (node 206:2642).
export function HealthConsentDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [submitting, setSubmitting] = useState(false)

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
    <OnboardingCardLayout step="Stap 2 van 4" title="Jouw klachten en blessures">
      <p className="text-sm text-muted-2">Meld je een klacht, dan slaan we die op. Dat zijn gezondheidsgegevens, daarom vragen we apart toestemming.</p>
      <div className="flex flex-col divide-y divide-divider rounded-xl bg-bg p-3.5">
        {ROWS.map(([label, value]) => (
          <div key={label} className="py-2 text-sm">
            <p className="font-semibold">{label}</p>
            <p className="text-muted">{value}</p>
          </div>
        ))}
      </div>
      <Button variant="primary" disabled={submitting} onClick={() => respond(true)} className="w-full">
        Akkoord
      </Button>
      <button type="button" disabled={submitting} onClick={() => respond(false)} className="text-center text-sm text-muted">
        Liever niet: dan kun je geen klachten melden
      </button>
    </OnboardingCardLayout>
  )
}
