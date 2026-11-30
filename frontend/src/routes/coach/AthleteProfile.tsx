import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface Profile {
  id: number
  name: string
  discipline: string | null
  prs: Array<{ exerciseName: string; value: string; achievedAt: string | null }>
  recentTrainings: Array<{ completionId: number; title: string; date: string; status: string; perceivedEffort: number | null }>
  progressChart: { exerciseName: string; weeks: Array<{ week: string; average: number }> } | null
}

// Figma 3.8 "Atleetprofiel" (node 12:634).
export function AthleteProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState<Profile | null>(null)

  useEffect(() => {
    apiFetch<Profile>(`/athletes/${id}`).then(setData)
  }, [id])

  if (!data) return null

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title={data.name} subtitle={data.discipline ?? undefined} onBack={() => navigate(-1)} />

      {data.prs.length > 0 && (
        <section className="mt-4">
          <p className="text-xs font-semibold text-muted">PERSOONLIJKE RECORDS</p>
          <div className="mt-2 flex gap-2 overflow-x-auto">
            {data.prs.map((pr) => (
              <div key={pr.exerciseName} className="shrink-0 rounded-lg bg-card p-3 text-center">
                <p className="text-xs text-muted">{pr.exerciseName}</p>
                <p className="font-heading font-bold">{pr.value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.progressChart && data.progressChart.weeks.length > 0 && (
        <section className="mt-6 rounded-lg bg-card p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted">{data.progressChart.exerciseName} · gemiddelde</p>
            <p className="text-xs text-muted">{data.progressChart.weeks.length} weken</p>
          </div>
          <div className="mt-3 flex items-end gap-2" style={{ height: 96 }}>
            {data.progressChart.weeks.map((w, i) => {
              const values = data.progressChart!.weeks.map((x) => x.average)
              const max = Math.max(...values)
              const min = Math.min(...values)
              const range = max - min || 1
              const heightPct = 30 + ((w.average - min) / range) * 70
              const isLast = i === data.progressChart!.weeks.length - 1
              return (
                <div key={w.week} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[11px] font-semibold">{w.average.toLocaleString('nl-NL', { minimumFractionDigits: 1 })}</span>
                  <div
                    className={`w-full rounded-t ${isLast ? 'bg-accent' : 'bg-chip'}`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[10px] text-muted">w{w.week.split('-W')[1]}</span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">RECENTE TRAININGEN</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          {data.recentTrainings.map((t) => (
            <button
              key={t.completionId}
              type="button"
              onClick={() => t.status !== 'niet_ingevuld' && navigate(`/afronding/${t.completionId}`)}
              className="flex w-full items-center justify-between p-3 text-left"
            >
              <span>
                <span className="block font-semibold">{t.title}</span>
                <span className="block text-xs text-muted">
                  {t.date}
                  {t.perceivedEffort !== null ? ` · zwaarte ${t.perceivedEffort}` : ''}
                </span>
              </span>
              <Tag label={t.status === 'niet_ingevuld' ? 'Niet ingevuld' : 'Gedaan'} variant={t.status === 'niet_ingevuld' ? 'neutral' : 'success'} />
            </button>
          ))}
          {data.recentTrainings.length === 0 && <p className="p-3 text-sm text-muted">Nog geen trainingen.</p>}
        </div>
      </section>

      <Button variant="primary" className="mt-6 w-full" onClick={() => navigate('/planning/sjabloon-kiezen')}>
        Training plannen voor {data.name.split(' ')[0]}
      </Button>
    </div>
  )
}
