import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Chip } from '../../components/Chip'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { CoachLayout } from './CoachLayout'
import { AfrondingenDesktop } from './AfrondingenDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface Completion {
  id: number
  status: 'gedaan' | 'deels' | 'gestopt' | 'niet_gedaan' | 'afgemeld' | 'niet_ingevuld'
  perceivedEffort: number | null
  note: string | null
  athleteId: number
  athleteName: string
  trainingTitle: string
  trainingDate: string
  hasComplaint: boolean
}

const FILTERS: Array<[string, string]> = [
  ['alles', 'Alles'],
  ['klachten', 'Klachten'],
  ['ongelezen', 'Ongelezen'],
  ['niet_ingevuld', 'Niet ingevuld'],
]

const STATUS_LABEL: Record<Completion['status'], string> = {
  gedaan: 'Gedaan',
  deels: 'Deels',
  gestopt: 'Gestopt',
  niet_gedaan: 'Niet gedaan',
  afgemeld: 'Afgemeld',
  niet_ingevuld: 'Niet ingevuld',
}

// Figma 3.1 "Afrondingen" (node 12:343).
export function Completions() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [filter, setFilter] = useState('alles')
  const [completions, setCompletions] = useState<Completion[]>([])

  useEffect(() => {
    apiFetch<{ completions: Completion[] }>(`/completions?filter=${filter}`).then((res) => setCompletions(res.completions))
  }, [filter])

  const notFilled = completions.filter((c) => c.status === 'niet_ingevuld')

  if (isDesktop) {
    return (
      <CoachLayout>
        <AfrondingenDesktop navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <CoachLayout>
      <div className="px-6 pt-12 text-ink">
        <p className="text-sm text-muted">Alles van na de training</p>
        <h1 className="font-heading text-2xl font-bold">Afrondingen</h1>

        <div className="mt-3 flex flex-wrap gap-2">
          {FILTERS.map(([key, label]) => (
            <Chip key={key} label={label} selected={filter === key} onClick={() => setFilter(key)} />
          ))}
        </div>

        <button type="button" onClick={() => navigate('/presentie')} className="mt-4 block">
          <span className="block font-semibold text-ink">Presentie-overzicht</span>
          <span className="block text-xs text-muted">Wie was er · per week of maand</span>
        </button>

        <div className="mt-4 flex flex-col gap-2">
          {completions.filter((c) => c.status !== 'niet_ingevuld').map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(`/afronding/${c.id}`)}
              className="flex items-center justify-between rounded-lg bg-card p-3 text-left"
            >
              <span>
                <span className="block font-semibold">{c.athleteName}</span>
                <span className="block text-xs text-muted">
                  {c.hasComplaint ? 'Klacht · ' : ''}
                  {STATUS_LABEL[c.status]}
                  {c.perceivedEffort !== null ? ` · zwaarte ${c.perceivedEffort}` : ''}
                </span>
              </span>
              <Tag label={c.hasComplaint ? 'Klacht' : STATUS_LABEL[c.status]} variant={c.hasComplaint ? 'accent' : 'success'} />
            </button>
          ))}
        </div>

        {notFilled.length > 0 && (
          <section className="mt-6">
            <p className="text-xs font-semibold text-muted">NOG NIET INGEVULD</p>
            <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
              {notFilled.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3">
                  <span>
                    <span className="block font-semibold">{c.athleteName}</span>
                    <span className="block text-xs text-muted">{c.trainingTitle}</span>
                  </span>
                  <span aria-hidden="true">🔔</span>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="mt-3 w-full"
              onClick={() => apiFetch('/completions/reminders', { method: 'POST' })}
            >
              Herinnering sturen aan {notFilled.length} atleten
            </Button>
          </section>
        )}
      </div>
    </CoachLayout>
  )
}
