import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { isoWeekKey, weekLabel, DAY_NAMES, startOfIsoWeek, toDateKey } from '../../lib/isoWeek'

interface Training {
  id: number
  title: string
  date: string
  time: string | null
  location: string | null
  status: 'gepubliceerd' | 'afgelast'
  completionId: number | null
  completionStatus: string | null
}
interface WeekResponse {
  trainings: Training[]
}

const STATUS_TAG: Record<string, { label: string; variant: 'accent' | 'success' | 'neutral' }> = {
  gedaan: { label: 'Gedaan', variant: 'success' },
  deels: { label: 'Deels', variant: 'accent' },
  gestopt: { label: 'Gestopt', variant: 'accent' },
  afgemeld: { label: 'Afgemeld', variant: 'neutral' },
  niet_ingevuld: { label: 'Niet ingevuld', variant: 'neutral' },
}

// 9.14 "Week & eerdere trainingen" (node 204:2776): laptop/web legt de huidige week links
// neer en "Eerdere weken" (de mobiele /week/eerder, hier ingevouwen) rechts, i.p.v. een
// aparte route. Figma's pijltjes op nog-geplande dagen (bv. "Do 4 dec ⟶ 9.6") worden niet
// gevolgd: alleen vandaag (⟶ /vandaag) en dagen met een echt resultaat (completion of
// afgelast, ⟶ terugkijken) zijn klikbaar — net als Week.tsx op mobiel, er is geen scherm om
// een nog niet ingevulde toekomstige dag te "bekijken".
export function WeekDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [currentWeek, setCurrentWeek] = useState<Training[]>([])
  const [history, setHistory] = useState<Training[]>([])
  const [before, setBefore] = useState<string>(() => new Date().toISOString().slice(0, 10))

  useEffect(() => {
    apiFetch<WeekResponse>(`/athlete/trainings?week=${isoWeekKey(new Date())}`).then((res) => setCurrentWeek(res.trainings))
  }, [])

  useEffect(() => {
    // Dedupe op id: React StrictMode voert deze effect in dev 2x uit bij mount, anders
    // komt dezelfde pagina er dubbel in te staan.
    apiFetch<{ trainings: Training[] }>(`/athlete/trainings/history?before=${before}`).then((res) =>
      setHistory((prev) => [...prev, ...res.trainings.filter((t) => !prev.some((p) => p.id === t.id))]),
    )
  }, [before])

  const monday = startOfIsoWeek(new Date())
  const todayKey = toDateKey(new Date())
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    const dateStr = toDateKey(d)
    return { date: d, dateStr, training: currentWeek.find((t) => t.date === dateStr) }
  })
  const weekRangeLabel = `${monday.getDate()}–${new Date(monday.getTime() + 6 * 86400000).getDate()} ${monday.toLocaleDateString('nl-NL', { month: 'short' })}`

  const historyGroups = new Map<string, Training[]>()
  for (const t of history) {
    const key = isoWeekKey(new Date(t.date))
    historyGroups.set(key, [...(historyGroups.get(key) ?? []), t])
  }

  function goTo(t: Training) {
    if (t.status === 'afgelast' || t.completionId) navigate(`/training/${t.id}/terugkijken`)
    else navigate('/nog-invullen')
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex-1">
        <p className="text-sm text-muted-2">Scroll terug om eerdere weken te zien</p>
        <h1 className="font-heading text-[28px] font-bold">Week &amp; eerdere trainingen</h1>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Deze week · {weekRangeLabel}</p>
          {days.map(({ date, dateStr, training }, i) => {
            const isToday = dateStr === todayKey
            const clickable = isToday || (training && (training.status === 'afgelast' || training.completionId))
            const tag = training
              ? training.status === 'afgelast'
                ? { label: 'Afgelast', variant: 'neutral' as const }
                : STATUS_TAG[training.completionStatus ?? ''] ?? { label: 'Gepland', variant: 'neutral' as const }
              : null
            return (
              <button
                key={dateStr}
                type="button"
                disabled={!clickable}
                onClick={() => (isToday ? navigate('/vandaag') : training && goTo(training))}
                className={`flex items-center gap-2.5 border-t py-[11px] text-left first:border-t-0 ${i === 0 ? 'border-transparent' : 'border-divider'} ${!clickable ? 'cursor-default' : ''}`}
              >
                <span className="min-w-0 flex-1">
                  {training ? (
                    <>
                      <span className="block text-sm font-semibold">
                        {DAY_NAMES[i]} {date.getDate()} · {training.title}
                      </span>
                      <span className="block text-xs text-muted">{training.time?.slice(0, 5) ?? ''}</span>
                    </>
                  ) : (
                    <span className="block text-sm text-muted">
                      {DAY_NAMES[i]} {date.getDate()} · Rust
                    </span>
                  )}
                </span>
                {isToday ? <Tag label="Vandaag" variant="accent" /> : tag && <Tag label={tag.label} variant={tag.variant} />}
              </button>
            )
          })}
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Eerdere weken</p>
          {Array.from(historyGroups.entries()).map(([weekKey, items]) => (
            <div key={weekKey}>
              <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted first:mt-0">{weekLabel(new Date(items[0].date))}</p>
              {items.map((t) => {
                const tag = t.status === 'afgelast' ? { label: 'Afgelast', variant: 'neutral' as const } : STATUS_TAG[t.completionStatus ?? ''] ?? STATUS_TAG.niet_ingevuld
                return (
                  <button key={t.id} type="button" onClick={() => goTo(t)} className="flex w-full items-center gap-2.5 border-t border-divider py-[11px] text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {new Date(t.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })} · {t.title}
                      </span>
                    </span>
                    <Tag label={tag.label} variant={tag.variant} />
                  </button>
                )
              })}
            </div>
          ))}
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setBefore(history[history.length - 1].date)}
              className="mt-3 text-center text-xs text-muted"
            >
              Scroll verder voor oudere trainingen
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
