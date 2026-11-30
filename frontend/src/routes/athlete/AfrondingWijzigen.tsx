import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Scale } from '../../components/Scale'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'

type Status = 'gedaan' | 'deels' | 'gestopt' | 'niet_gedaan'
const STATUS_OPTIONS: Array<{ value: Status; label: string; subtext: string }> = [
  { value: 'gedaan', label: 'Gedaan', subtext: 'Alles volgens schema' },
  { value: 'deels', label: 'Deels', subtext: 'Niet alles, of aangepast' },
  { value: 'gestopt', label: 'Gestopt', subtext: 'Door pijn of een klacht' },
  { value: 'niet_gedaan', label: 'Niet gedaan', subtext: 'Niet getraind' },
]

interface TrainingWithCompletion {
  id: number
  title: string
  date: string
  completion: { id: number; status: Status; perceivedEffort: number | null; note: string | null } | null
}

// Figma 5.16 "Afronding wijzigen" (node 187:1496).
export function AfrondingWijzigen() {
  const { trainingId } = useParams()
  const navigate = useNavigate()
  const [training, setTraining] = useState<TrainingWithCompletion | null>(null)
  const [status, setStatus] = useState<Status>('gedaan')
  const [effort, setEffort] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [showNote, setShowNote] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<TrainingWithCompletion>(`/athlete/trainings/${trainingId}`).then((t) => {
      setTraining(t)
      if (t.completion) {
        setStatus(t.completion.status)
        setEffort(t.completion.perceivedEffort)
        setNote(t.completion.note ?? '')
      }
    })
  }, [trainingId])

  if (!training || !training.completion) return null
  const originalEffort = training.completion.perceivedEffort

  async function save() {
    setSaving(true)
    setError(null)
    try {
      await apiFetch(`/completions/${training!.completion!.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status, perceived_effort: effort, note: note || null }),
      })
      navigate(`/training/${trainingId}/terugkijken`)
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409 ? 'Wijzigen kan niet meer: het is langer dan 24 uur na de training.' : 'Er ging iets mis.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Afronding wijzigen" subtitle={`${training.title} · ${new Date(training.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}`} onBack={() => navigate(-1)} />
      <p className="mt-1 text-xs text-muted">Kan tot 24 uur na de training · je coach ziet dat het is aangepast</p>

      <p className="mt-4 text-sm font-semibold">Wat heb je gedaan?</p>
      <div className="mt-2 space-y-2">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setStatus(opt.value)}
            className={`block w-full rounded-lg p-3 text-left ${status === opt.value ? 'bg-ink text-white' : 'bg-card text-ink'}`}
          >
            <span className="block font-semibold">{opt.label}</span>
            <span className={`block text-xs ${status === opt.value ? 'text-white/70' : 'text-muted'}`}>{opt.subtext}</span>
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm font-semibold">Hoe zwaar was het?</p>
      <Scale value={effort} onChange={setEffort} fillMode="single" lowLabel="Heel licht" highLabel="Maximaal" />
      {originalEffort !== null && (
        <p className="mt-1 text-xs text-accent-text">Eerder ingevuld: {originalEffort}. Tik een ander cijfer om het te wijzigen.</p>
      )}

      {showNote ? (
        <label className="mt-4 block">
          <span className="text-xs font-semibold text-muted">Opmerking (optioneel)</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 h-20 w-full rounded-lg border border-line bg-white p-3 text-sm" />
        </label>
      ) : (
        <button type="button" onClick={() => setShowNote(true)} className="mt-4 block text-sm font-semibold text-accent-text">
          + Tijden of opmerking toevoegen (optioneel)
        </button>
      )}

      {error && <p className="mt-4 text-sm text-accent">{error}</p>}

      <Button variant="primary" className="mt-8 w-full" disabled={saving} onClick={save}>
        Wijziging opslaan
      </Button>
    </div>
  )
}
