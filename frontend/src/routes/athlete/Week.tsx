import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { AthleteLayout } from './AthleteLayout'
import { WeekDesktop } from './WeekDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { apiFetch } from '../../lib/api'
import { addWeeks, DAY_NAMES, isoWeekKey, startOfIsoWeek, toDateKey } from '../../lib/isoWeek'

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
  plannedCount: number
  doneCount: number
  percentage: number | null
}

const STATUS_TAG: Record<string, { label: string; variant: 'accent' | 'success' | 'neutral' }> = {
  gedaan: { label: 'Gedaan', variant: 'success' },
  deels: { label: 'Deels', variant: 'accent' },
  gestopt: { label: 'Gestopt', variant: 'accent' },
  afgemeld: { label: 'Afgemeld', variant: 'neutral' },
  niet_ingevuld: { label: 'Niet ingevuld', variant: 'neutral' },
}

// Figma 4.6 "Week" (node 13:701).
export function Week() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [anchor, setAnchor] = useState(() => new Date())
  const [data, setData] = useState<WeekResponse | null>(null)

  useEffect(() => {
    apiFetch<WeekResponse>(`/athlete/trainings?week=${isoWeekKey(anchor)}`).then(setData)
  }, [anchor])

  if (isDesktop) {
    return (
      <AthleteLayout>
        <WeekDesktop navigate={navigate} />
      </AthleteLayout>
    )
  }

  const monday = startOfIsoWeek(anchor)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    const dateStr = toDateKey(d)
    return { date: d, dateStr, training: data?.trainings.find((t) => t.date === dateStr) }
  })
  const todayKey = toDateKey(new Date())

  return (
    <AthleteLayout>
      <div className="px-6 pt-12 text-ink">
        <TopBar title={`Week ${isoWeekKey(anchor).split('-W')[1]}`} />

        <div className="mt-4 rounded-2xl bg-ink p-4 text-white">
          <p className="text-xs text-muted">Deze week</p>
          <div className="mt-1 flex items-center justify-between">
            <p className="font-bold">
              {data?.doneCount ?? 0} van {data?.plannedCount ?? 0} gedaan
            </p>
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-accent text-xs font-bold">
              {data?.percentage ?? 0}%
            </span>
          </div>
        </div>

        <div className="mt-4 divide-y divide-divider rounded-lg bg-card">
          {days.map(({ date, dateStr, training }, i) => {
            const isToday = dateStr === todayKey
            const tag = training
              ? training.status === 'afgelast'
                ? { label: 'Afgelast', variant: 'neutral' as const }
                : STATUS_TAG[training.completionStatus ?? ''] ?? { label: 'Gepland', variant: 'neutral' as const }
              : null
            return (
              <button
                key={dateStr}
                type="button"
                disabled={!isToday}
                onClick={() => isToday && navigate('/vandaag')}
                className={`flex w-full items-center justify-between p-3 text-left ${isToday ? 'bg-accent-soft' : ''}`}
              >
                <span className="w-10 shrink-0 text-xs font-semibold text-muted">
                  {DAY_NAMES[i]} {date.getDate()}
                </span>
                {training ? (
                  <span className="flex-1 px-2">
                    <span className="block font-semibold">{training.title}</span>
                    <span className="block text-xs text-muted">{training.time?.slice(0, 5)}</span>
                  </span>
                ) : (
                  <span className="flex-1 px-2 text-sm text-muted">Rust</span>
                )}
                {isToday ? <Tag label="Vandaag" variant="accent" /> : tag && <Tag label={tag.label} variant={tag.variant} />}
              </button>
            )
          })}
        </div>

        <div className="mt-4 flex items-center justify-between text-sm font-semibold">
          <button type="button" onClick={() => navigate('/week/eerder')} className="text-accent-text">
            ‹ Eerdere trainingen
          </button>
          <button type="button" onClick={() => setAnchor((a) => addWeeks(a, 1))}>
            Week {Number(isoWeekKey(addWeeks(anchor, 1)).split('-W')[1])} ›
          </button>
        </div>
      </div>
    </AthleteLayout>
  )
}
