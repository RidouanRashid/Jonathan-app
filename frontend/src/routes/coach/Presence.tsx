import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { PresenceDesktop } from './PresenceDesktop'
import { CoachLayout } from './CoachLayout'

interface AthleteRow {
  athleteId: number
  athleteName: string
  counts: Record<string, number>
  percentage: number | null
}

const STATUS_COLOR: Record<string, string> = {
  gedaan: 'bg-success',
  deels: 'bg-warn-line',
  afgemeld: 'bg-border',
  niet_gedaan: 'bg-accent',
  niet_ingevuld: 'bg-white border border-border',
}

// Figma 3.4 "Presentie" (node 103:950).
export function Presence() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [period, setPeriod] = useState<'week' | 'maand'>('maand')
  const [athletes, setAthletes] = useState<AthleteRow[]>([])
  const [average, setAverage] = useState<number | null>(null)

  const [totalAfgemeld, setTotalAfgemeld] = useState(0)
  const [totalNietIngevuld, setTotalNietIngevuld] = useState(0)

  useEffect(() => {
    apiFetch<{ averagePercentage: number | null; totalAfgemeld: number; totalNietIngevuld: number; athletes: AthleteRow[] }>(
      `/presence?period=${period}`,
    ).then((res) => {
      setAthletes(res.athletes)
      setAverage(res.averagePercentage)
      setTotalAfgemeld(res.totalAfgemeld)
      setTotalNietIngevuld(res.totalNietIngevuld)
    })
  }, [period])

  if (isDesktop) {
    return (
      <CoachLayout>
        <PresenceDesktop navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Presentie" subtitle="Alle atleten" onBack={() => navigate(-1)} />

      <div className="mt-3 flex overflow-hidden rounded-lg border border-line">
        {(['week', 'maand'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            className={`flex-1 py-2 text-sm font-semibold capitalize ${period === p ? 'bg-ink text-white' : 'bg-white text-ink'}`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-card p-3">
          <p className="text-xs text-muted">Gem. presentie</p>
          <p className="font-semibold">{average ?? '–'}%</p>
        </div>
        <div className="rounded-lg bg-card p-3">
          <p className="text-xs text-muted">Afgemeld</p>
          <p className="font-semibold">{totalAfgemeld}×</p>
        </div>
        <div className="rounded-lg bg-card p-3">
          <p className="text-xs text-muted">Niet ingevuld</p>
          <p className="font-semibold">{totalNietIngevuld}×</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {athletes.map((a) => (
          <button key={a.athleteId} type="button" onClick={() => navigate(`/atleet/${a.athleteId}`)} className="text-left">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{a.athleteName}</span>
              <span className={a.percentage !== null && a.percentage < 75 ? 'text-accent' : ''}>{a.percentage ?? '–'}%</span>
            </div>
            <div className="mt-1 flex gap-1">
              {Object.entries(a.counts)
                .flatMap(([status, n]) => Array.from({ length: n }, () => status))
                .map((status, i) => (
                  <span key={i} className={`h-3 w-3 rounded-sm ${STATUS_COLOR[status] ?? 'bg-subtle'}`} />
                ))}
            </div>
          </button>
        ))}
      </div>

      <p className="mt-6 text-xs text-muted">
        Presentie = (gedaan + deels) ÷ (gepland − afgemeld). Tik op een atleet voor details.
      </p>

      <Button variant="outline" className="mt-4 w-full" onClick={() => window.open(`/api/presence/export.csv?period=${period}`, '_blank')}>
        Exporteren (CSV)
      </Button>
    </div>
  )
}
