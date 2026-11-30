import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Dialog } from '../components/Dialog'
import { Tag } from '../components/Tag'
import { Button } from '../components/Button'
import { apiFetch } from '../lib/api'

interface Training {
  id: number
  title: string
  date: string
  status: 'gepubliceerd' | 'afgelast'
  completionStatus: string | null
}

const STATUS_TAG: Record<string, string> = {
  gedaan: 'Gedaan', deels: 'Deels', gestopt: 'Gestopt', afgemeld: 'Afgemeld', niet_ingevuld: 'Niet ingevuld',
}

// Figma 5.9 "Training koppelen" (node 147:1169) — bottom sheet, tap koppelt en gaat terug.
export function TrainingPicker() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo ?? '/chat'
  const [trainings, setTrainings] = useState<Training[]>([])

  useEffect(() => {
    apiFetch<{ trainings: Training[] }>('/athlete/trainings/feed').then((res) => setTrainings(res.trainings))
  }, [])

  function pick(t: Training) {
    navigate(returnTo, { state: { attachedTraining: { id: t.id, title: t.title } } })
  }

  return (
    <Dialog onClose={() => navigate(returnTo)}>
      <h2 className="font-heading text-lg font-bold text-ink">Over welke training?</h2>
      <p className="mt-1 text-sm text-muted">De training komt als kaartje boven je bericht. Je coach ziet meteen waar het over gaat.</p>

      <div className="mt-4 max-h-[50vh] divide-y divide-divider overflow-y-auto rounded-lg bg-white">
        {trainings.map((t) => {
          const today = new Date().toISOString().slice(0, 10)
          const label = t.status === 'afgelast' ? 'Afgelast' : t.date === today ? 'Gepland' : STATUS_TAG[t.completionStatus ?? ''] ?? 'Niet ingevuld'
          return (
            <button key={t.id} type="button" onClick={() => pick(t)} className="flex w-full items-center justify-between p-3 text-left">
              <span>
                <span className="block font-semibold">{t.title}</span>
                <span className="block text-xs text-muted">
                  {t.date === today ? 'Vandaag' : new Date(t.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
              </span>
              <Tag label={label} variant={label === 'Gedaan' ? 'success' : label === 'Deels' || label === 'Gestopt' ? 'accent' : 'neutral'} />
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-xs text-muted">Geen filters: de laatste trainingen staan bovenaan, scroll voor oudere.</p>

      <Button variant="outline" className="mt-4 w-full" onClick={() => navigate(returnTo)}>
        Annuleren
      </Button>
    </Dialog>
  )
}
