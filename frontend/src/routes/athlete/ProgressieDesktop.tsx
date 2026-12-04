import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'

interface Pr {
  exerciseName: string
  category: 'lopen' | 'kracht' | null
  value: string
  isEstimated: boolean
  achievedAt: string | null
}
interface KmWeek {
  week: string
  km: number
}
interface Profile {
  name: string
  discipline: string | null
  kmPerWeek: KmWeek[]
}
interface HistoryTraining {
  id: number
  title: string
  date: string
  status: 'gepubliceerd' | 'afgelast'
  completionId: number | null
  completionStatus: string | null
  messageCount: number | null
}

const PERCENTAGES = [50, 60, 70, 75, 80, 85, 90, 95]
const STATUS_TAG: Record<string, { label: string; variant: 'accent' | 'success' | 'neutral' }> = {
  gedaan: { label: 'Gedaan', variant: 'success' },
  deels: { label: 'Deels', variant: 'accent' },
  gestopt: { label: 'Gestopt', variant: 'accent' },
  afgemeld: { label: 'Afgemeld', variant: 'neutral' },
  niet_ingevuld: { label: 'Niet ingevuld', variant: 'neutral' },
}

function parseNumeric(value: string): number | null {
  const match = value.replace(',', '.').match(/-?\d+(\.\d+)?/)
  return match ? parseFloat(match[0]) : null
}

const todayKey = new Date().toISOString().slice(0, 10)

// 9.18 "Progressie" (node 193:1751): laptop/web legt een gemengde tegelrij (lopen + kracht
// PR's, max 3+3) bovenaan, "Eerdere trainingen" links en "Rekenhulp kracht" rechts neer —
// vervangt de mobiele tab-indeling (Lopen/Kracht). "Eerdere trainingen" hergebruikt dezelfde
// /athlete/trainings/history-data als 9.14, nu met een nieuw messageCount-leesveld voor
// Figma's "x berichten"-tekst. De "nieuw"-markering (rode rand) op een PR-tegel is niet uit
// Figma's mockup overgenomen als vast concept — er is geen "isNew"-veld; hier geïnterpreteerd
// als "vandaag behaald" (achievedAt === vandaag), wat overeenkomt met hoe een PR ontstaat
// (5.15 Nieuw PR zet achieved_at altijd op CURDATE()). "Kilometers per week" (bestaande
// mobiele functionaliteit) staat als extra paneel onder de rekenhulp, niet in Figma's
// screenshot maar wel echte data — weglaten zou een bestaande grafiek laten verdwijnen.
export function ProgressieDesktop({ profile, prs, navigate }: { profile: Profile; prs: Pr[]; navigate: ReturnType<typeof useNavigate> }) {
  const lopen = prs.filter((p) => p.category === 'lopen').slice(0, 3)
  const kracht = prs.filter((p) => p.category === 'kracht').slice(0, 3)
  const firstKracht = prs.find((p) => p.category === 'kracht')
  const [calcExercise, setCalcExercise] = useState<string | null>(firstKracht?.exerciseName ?? null)
  const [history, setHistory] = useState<HistoryTraining[]>([])

  const allKracht = prs.filter((p) => p.category === 'kracht')
  const calc = allKracht.find((p) => p.exerciseName === calcExercise)
  const calcBase = calc ? parseNumeric(calc.value) : null

  useEffect(() => {
    apiFetch<{ trainings: HistoryTraining[] }>('/athlete/trainings/history').then((res) => setHistory(res.trainings))
  }, [])

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <p className="text-sm text-muted-2">
        {profile.name}
        {lopen.length > 0 ? ` · ${lopen.map((p) => p.exerciseName).join(' · ')}` : ''}
      </p>
      <h1 className="font-heading text-[28px] font-bold">Progressie</h1>

      <button type="button" onClick={() => navigate('/prs')} className="mt-4 flex gap-3 text-left">
        {[...lopen, ...kracht].map((pr) => {
          const isNew = pr.achievedAt === todayKey
          return (
            <div
              key={pr.exerciseName}
              className={`flex-1 rounded-[14px] border bg-card px-4 py-3.5 ${isNew ? 'border-accent' : 'border-line'}`}
            >
              <p className="text-xs font-bold text-muted">{pr.exerciseName}</p>
              <p className={`font-heading text-2xl font-bold ${isNew ? 'text-accent' : ''}`}>{pr.value}</p>
              <p className="text-[11px] text-muted-2">
                {pr.category === 'kracht'
                  ? pr.isEstimated
                    ? 'geschat'
                    : `1RM${pr.achievedAt ? ` · ${new Date(pr.achievedAt).toLocaleDateString('nl-NL', { month: 'short' })}` : ''}`
                  : isNew
                    ? `nieuw · ${new Date(pr.achievedAt!).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}`
                    : pr.achievedAt
                      ? new Date(pr.achievedAt).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })
                      : ''}
              </p>
            </div>
          )
        })}
      </button>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Eerdere trainingen</p>
          {history.map((t) => {
            const tag = t.status === 'afgelast' ? { label: 'Afgelast', variant: 'neutral' as const } : STATUS_TAG[t.completionStatus ?? ''] ?? STATUS_TAG.niet_ingevuld
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => navigate(`/training/${t.id}/terugkijken`)}
                className="flex items-center gap-3 border-t border-divider py-[11px] text-left first:border-t-0 first:pt-0"
              >
                <span className="w-20 shrink-0 text-xs font-semibold text-muted">
                  {new Date(t.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
                <span className="flex-1 text-sm font-semibold">{t.title}</span>
                <span className="text-xs text-muted-2">{t.messageCount ? `${t.messageCount} berichten` : ''}</span>
                <Tag label={tag.label} variant={tag.variant} />
              </button>
            )
          })}
          {history.length === 0 && <p className="text-sm text-muted">Nog geen eerdere trainingen.</p>}
        </div>

        <div className="flex w-[420px] shrink-0 flex-col gap-2.5 overflow-y-auto">
          {allKracht.length > 0 && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card px-[18px] py-4">
              <p className="font-heading text-base font-bold">Rekenhulp kracht</p>
              <select
                value={calcExercise ?? ''}
                onChange={(e) => setCalcExercise(e.target.value)}
                className="w-full rounded-lg border border-line bg-bg p-2 text-sm"
              >
                {allKracht.map((pr) => (
                  <option key={pr.exerciseName} value={pr.exerciseName}>
                    {pr.exerciseName} · 1RM {pr.value}
                  </option>
                ))}
              </select>
              {calcBase !== null && (
                <div className="flex flex-wrap gap-2">
                  {PERCENTAGES.map((pct) => (
                    <div
                      key={pct}
                      className={`flex w-[86px] flex-col items-center rounded-[10px] border py-2 ${
                        pct === 85 ? 'border-ink bg-ink text-white' : 'border-line bg-bg'
                      }`}
                    >
                      <span className={`text-[11px] font-semibold ${pct === 85 ? 'text-on-dark-muted' : 'text-muted'}`}>{pct}%</span>
                      <span className="text-base font-bold">{Math.round((calcBase * pct) / 100 / 2.5) * 2.5} kg</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted">Afgerond op 2,5 kg. Percentages in je schema worden al automatisch omgerekend.</p>
            </div>
          )}

          {profile.kmPerWeek.some((w) => w.km > 0) && (
            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-card px-[18px] py-4">
              <div className="flex items-baseline justify-between">
                <p className="font-heading text-base font-bold">Kilometers per week</p>
                <p className="text-xs text-muted">km · voor 800m+</p>
              </div>
              <div className="flex items-end gap-2" style={{ height: 96 }}>
                {profile.kmPerWeek.map((w, i) => {
                  const max = Math.max(...profile.kmPerWeek.map((x) => x.km), 1)
                  const isLast = i === profile.kmPerWeek.length - 1
                  return (
                    <div key={w.week} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-xs font-semibold">{w.km}</span>
                      <div className={`w-full rounded ${isLast ? 'bg-accent' : 'bg-chip'}`} style={{ height: Math.max(4, (w.km / max) * 64) }} />
                      <span className="text-xs text-muted">{w.week}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
