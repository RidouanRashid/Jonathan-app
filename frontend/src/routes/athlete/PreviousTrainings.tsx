import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { isoWeekKey, weekLabel } from '../../lib/isoWeek'

interface Training {
  id: number
  title: string
  date: string
  time: string | null
  status: 'gepubliceerd' | 'afgelast'
  completionId: number | null
  completionStatus: string | null
}

const STATUS_TAG: Record<string, { label: string; variant: 'accent' | 'success' | 'neutral' }> = {
  gedaan: { label: 'Gedaan', variant: 'success' },
  deels: { label: 'Deels', variant: 'accent' },
  gestopt: { label: 'Gestopt', variant: 'accent' },
  afgemeld: { label: 'Afgemeld', variant: 'neutral' },
  niet_ingevuld: { label: 'Niet ingevuld', variant: 'neutral' },
}

// Figma 4.7 "Eerdere trainingen" (node 144:963) — subscherm van /week.
export function PreviousTrainings() {
  const navigate = useNavigate()
  const [trainings, setTrainings] = useState<Training[]>([])
  const [before, setBefore] = useState<string>(() => new Date().toISOString().slice(0, 10))

  useEffect(() => {
    // Dedupe op id: React StrictMode voert deze effect in dev 2x uit bij mount, anders
    // komt dezelfde pagina er dubbel in te staan.
    apiFetch<{ trainings: Training[] }>(`/athlete/trainings/history?before=${before}`).then((res) =>
      setTrainings((prev) => [...prev, ...res.trainings.filter((t) => !prev.some((p) => p.id === t.id))]),
    )
  }, [before])

  const groups = new Map<string, Training[]>()
  for (const t of trainings) {
    const key = isoWeekKey(new Date(t.date))
    groups.set(key, [...(groups.get(key) ?? []), t])
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Eerdere trainingen" subtitle="Alles wat je deed" onBack={() => navigate(-1)} />

      {Array.from(groups.entries()).map(([weekKey, items]) => {
        const done = items.filter((i) => ['gedaan', 'deels'].includes(i.completionStatus ?? '')).length
        return (
          <section key={weekKey} className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{weekLabel(new Date(items[0].date))}</p>
              <p className="text-xs text-muted">
                {done} van {items.length} gedaan
              </p>
            </div>
            <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
              {items.map((t) => {
                const tag = t.status === 'afgelast' ? { label: 'Afgelast', variant: 'neutral' as const } : STATUS_TAG[t.completionStatus ?? ''] ?? STATUS_TAG.niet_ingevuld
                const notFilledIn = t.status === 'gepubliceerd' && !t.completionId
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigate(notFilledIn ? '/nog-invullen' : `/training/${t.id}/terugkijken`)}
                    className="flex w-full items-center gap-3 p-3 text-left"
                  >
                    <span className="flex h-10 w-10 flex-col items-center justify-center rounded-lg bg-subtle text-[10px] font-bold uppercase">
                      <span className="text-muted">{new Date(t.date).toLocaleDateString('nl-NL', { weekday: 'short' })}</span>
                      {new Date(t.date).getDate()}
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">{t.title}</span>
                    </span>
                    <Tag label={tag.label} variant={tag.variant} />
                    <span aria-hidden="true">›</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}

      {trainings.length > 0 && (
        <button
          type="button"
          onClick={() => setBefore(trainings[trainings.length - 1].date)}
          className="mt-4 block w-full text-center text-xs text-muted"
        >
          Scroll verder voor oudere trainingen
        </button>
      )}
    </div>
  )
}
