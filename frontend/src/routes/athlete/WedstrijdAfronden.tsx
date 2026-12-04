import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Button } from '../../components/Button'
import { InputField } from '../../components/InputField'
import { apiFetch } from '../../lib/api'
import { AthleteLayout } from './AthleteLayout'
import { WedstrijdAfrondenDesktop } from './WedstrijdAfrondenDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface TrainingInfo {
  id: number
  title: string
  date: string
  location: string | null
}
type Round = 'serie' | 'halve_finale' | 'finale'
const ROUNDS: Array<{ value: Round; label: string }> = [
  { value: 'serie', label: 'Serie' },
  { value: 'halve_finale', label: 'Halve finale' },
  { value: 'finale', label: 'Finale' },
]

function parseNumeric(value: string): number | null {
  const match = value.replace(',', '.').match(/-?\d+(\.\d+)?/)
  return match ? parseFloat(match[0]) : null
}

// Figma 5.14 "Wedstrijd afronden" (node 187:1428).
export function WedstrijdAfronden() {
  const { trainingId } = useParams()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [training, setTraining] = useState<TrainingInfo | null>(null)
  const [previousPr, setPreviousPr] = useState<string | null>(null)
  const [resultValue, setResultValue] = useState('')
  const [round, setRound] = useState<Round>('serie')
  const [placing, setPlacing] = useState('')
  const [electronicTiming, setElectronicTiming] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiFetch<{ id: number; title: string; date: string; blocks: unknown[] }>(`/athlete/trainings/${trainingId}`).then((t) => {
      setTraining({ id: t.id, title: t.title, date: t.date, location: null })
      apiFetch<{ prs: Array<{ exerciseName: string; value: string }> }>('/prs').then((res) => {
        const existing = res.prs.find((p) => p.exerciseName === t.title)
        if (existing) setPreviousPr(existing.value)
      })
    })
  }, [trainingId])

  const newNumeric = parseNumeric(resultValue)
  const prevNumeric = previousPr ? parseNumeric(previousPr) : null
  const looksFaster = electronicTiming && newNumeric !== null && prevNumeric !== null && newNumeric < prevNumeric

  async function save() {
    setSaving(true)
    try {
      const res = await apiFetch<{ isNewPr: boolean; previousValue: string | null; exerciseName: string; newValue: string; coachName: string }>(
        `/trainings/${trainingId}/competition`,
        {
          method: 'POST',
          body: JSON.stringify({
            result_value: resultValue.trim(),
            round,
            placing: placing.trim() || undefined,
            electronic_timing: electronicTiming,
          }),
        },
      )
      if (res.isNewPr) {
        navigate(`/pr/nieuw`, {
          state: { exerciseName: res.exerciseName, newValue: res.newValue, previousValue: res.previousValue, coachName: res.coachName },
        })
      } else {
        navigate('/vandaag')
      }
    } finally {
      setSaving(false)
    }
  }

  if (!training) return null

  if (isDesktop) {
    return (
      <AthleteLayout>
        <WedstrijdAfrondenDesktop training={training} previousPr={previousPr} navigate={navigate} />
      </AthleteLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title={training.title} subtitle={`${new Date(training.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}${training.location ? ` · ${training.location}` : ''}`} onBack={() => navigate(-1)} />

      <p className="mt-4 text-xs font-semibold text-muted">JE TIJD</p>
      <div className="mt-2 rounded-lg bg-card p-6 text-center">
        <input
          value={resultValue}
          onChange={(e) => setResultValue(e.target.value)}
          placeholder="0,00"
          inputMode="decimal"
          className="w-full bg-transparent text-center font-heading text-5xl font-bold text-ink outline-none"
        />
        <p className="mt-1 text-xs text-muted">Tik om te wijzigen</p>
      </div>

      {looksFaster && previousPr && (
        <p className="mt-3 rounded-lg bg-accent-soft p-3 text-sm text-accent-text">
          Sneller dan je PR ({previousPr}). Na opslaan wordt dit je nieuwe PR.
        </p>
      )}

      <p className="mt-6 text-xs font-semibold text-muted">RONDE</p>
      <div className="mt-2 flex overflow-hidden rounded-lg border border-line">
        {ROUNDS.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => setRound(r.value)}
            className={`flex-1 py-2 text-sm font-semibold ${round === r.value ? 'bg-ink text-white' : 'bg-white text-ink'}`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <InputField label="Plaats (optioneel)" value={placing} onChange={(e) => setPlacing(e.target.value)} placeholder="3e in serie 2" />
      </div>

      <div className="mt-4 rounded-lg bg-card p-3">
        <p className="mb-2 text-xs font-semibold text-muted">OPTIES</p>
        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm font-semibold">Elektronische tijd</span>
            <span className="block text-xs text-muted">Handtijd telt niet als officieel PR</span>
          </span>
          <input type="checkbox" checked={electronicTiming} onChange={(e) => setElectronicTiming(e.target.checked)} className="h-5 w-5 accent-ink" />
        </label>
      </div>

      <Button variant="primary" className="mt-8 w-full" disabled={saving || resultValue.trim() === ''} onClick={save}>
        Opslaan
      </Button>
    </div>
  )
}
