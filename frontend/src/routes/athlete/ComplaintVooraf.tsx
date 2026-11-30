import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { Scale } from '../../components/Scale'
import { Button } from '../../components/Button'
import { BodyMap, type BodyPoint } from '../../components/BodyMap'
import { apiFetch } from '../../lib/api'

interface NavState {
  trainingId?: number
}

const CAPABILITY_OPTIONS: Array<{ value: 'alleen_kracht' | 'alleen_loopwerk' | 'niets'; label: string }> = [
  { value: 'alleen_kracht', label: 'Alleen kracht' },
  { value: 'alleen_loopwerk', label: 'Alleen loopwerk' },
  { value: 'niets', label: 'Niets' },
]

// Figma 4.10 "Klacht vooraf" (node 13:799).
export function ComplaintVooraf() {
  const navigate = useNavigate()
  const location = useLocation()
  const trainingId = (location.state as NavState | null)?.trainingId
  const [point, setPoint] = useState<BodyPoint | null>(null)
  const [painLevel, setPainLevel] = useState<number | null>(null)
  const [capability, setCapability] = useState<(typeof CAPABILITY_OPTIONS)[number]['value'] | null>('alleen_kracht')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (!point || painLevel === null) return
    setSaving(true)
    try {
      await apiFetch('/complaints', {
        method: 'POST',
        body: JSON.stringify({
          context: 'vooraf',
          training_id: trainingId,
          body_location: point.bodyLocation,
          side: point.side,
          pain_level: painLevel,
          capability,
        }),
      })
      navigate('/vandaag')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Waar heb je last van?" onBack={() => navigate(-1)} />
      <p className="text-sm text-muted">Je coach ziet dit vóór de training en past je schema aan.</p>

      <p className="mt-4 text-xs font-semibold text-muted">TIK WAAR JE HET VOELT</p>
      <BodyMap onPick={setPoint} />
      {point && (
        <p className="mt-2 text-center text-sm font-semibold">
          {point.bodyLocation} {point.side !== 'n.v.t.' ? `(${point.side})` : ''}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm font-semibold">Hoeveel pijn?</p>
        <p className="font-bold text-accent-text">{painLevel ?? '–'}/10</p>
      </div>
      <Scale value={painLevel} onChange={setPainLevel} fillMode="fill" lowLabel="Licht" highLabel="Ondraaglijk" />

      <p className="mt-6 text-sm font-semibold">Wat kun je wel?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {CAPABILITY_OPTIONS.map((opt) => (
          <Chip key={opt.value} label={opt.label} selected={capability === opt.value} onClick={() => setCapability(opt.value)} />
        ))}
      </div>

      <Button variant="primary" className="mt-8 w-full" disabled={saving || !point || painLevel === null} onClick={submit}>
        Stuur naar coach
      </Button>
    </div>
  )
}
