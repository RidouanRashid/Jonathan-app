import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface NavState {
  trainingId?: number
}

const REASONS: Array<{ reason: 'ziek' | 'kan_niet' | 'later'; label: string; subtext: string }> = [
  { reason: 'ziek', label: 'Ziek', subtext: 'Afmelden, verder niets invullen' },
  { reason: 'kan_niet', label: 'Kan niet', subtext: 'Andere afspraak, school of werk' },
  { reason: 'later', label: 'Ik kom later', subtext: '+15, +30 of +60 minuten' },
]

// Figma 4.9 "Afmelden" (node 169:1331).
export function SignOff() {
  const navigate = useNavigate()
  const location = useLocation()
  const trainingId = (location.state as NavState | null)?.trainingId
  const [laterMinutes, setLaterMinutes] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  async function signoff(reason: 'ziek' | 'kan_niet' | 'later', lateMinutes?: number) {
    if (!trainingId) return
    setSaving(true)
    try {
      await apiFetch(`/trainings/${trainingId}/signout`, {
        method: 'POST',
        body: JSON.stringify({ reason, late_minutes: lateMinutes }),
      })
      navigate('/vandaag')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Kun je niet (volledig) trainen?" onBack={() => navigate(-1)} />
      <p className="text-sm text-muted">Eén tik is genoeg. Je coach krijgt direct bericht.</p>

      <div className="mt-4 space-y-2">
        {REASONS.map(({ reason, label, subtext }) => (
          <div key={reason} className="rounded-lg bg-card p-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => (reason === 'later' ? setLaterMinutes((m) => (m === null ? 30 : null)) : signoff(reason))}
              className="block w-full text-left"
            >
              <span className="block font-semibold">{label}</span>
              <span className="block text-xs text-muted">{subtext}</span>
            </button>
            {reason === 'later' && laterMinutes !== null && (
              <div className="mt-3">
                <div className="flex gap-2">
                  {[15, 30, 60].map((m) => (
                    <Chip key={m} label={`+${m}`} selected={laterMinutes === m} onClick={() => setLaterMinutes(m)} />
                  ))}
                </div>
                <Button variant="primary" className="mt-3 w-full" disabled={saving} onClick={() => signoff('later', laterMinutes)}>
                  Bevestigen
                </Button>
              </div>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={() => navigate('/klacht/vooraf', { state: { trainingId } })}
          className="block w-full rounded-lg bg-accent-soft p-3 text-left"
        >
          <span className="block font-semibold text-accent-text">Klacht of blessure</span>
          <span className="block text-xs text-accent-text">Tik aan waar; je coach past je training aan</span>
        </button>
      </div>

      <Button variant="outline" className="mt-6 w-full" onClick={() => navigate(-1)}>
        Toch gewoon trainen
      </Button>
    </div>
  )
}
