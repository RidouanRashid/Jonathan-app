import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { AthleteLayout } from './AthleteLayout'
import { ProgressieDesktop } from './ProgressieDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'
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

const PERCENTAGES = [50, 60, 70, 75, 80, 85, 90, 95]

// Parseert "100 kg" / "24,85 s" / "100" naar een getal (komma = decimaalteken).
function parseNumeric(value: string): number | null {
  const match = value.replace(',', '.').match(/-?\d+(\.\d+)?/)
  return match ? parseFloat(match[0]) : null
}

// Figma 5.10/5.11 "Progressie" (node 14:980 / 135:900).
export function Progressie() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [tab, setTab] = useState<'lopen' | 'kracht'>('lopen')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [prs, setPrs] = useState<Pr[] | null>(null)
  const [calcExercise, setCalcExercise] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<Profile>('/athlete/profile').then(setProfile)
    apiFetch<{ prs: Pr[] }>('/prs').then((res) => {
      setPrs(res.prs)
      const firstKracht = res.prs.find((p) => p.category === 'kracht')
      if (firstKracht) setCalcExercise(firstKracht.exerciseName)
    })
  }, [])

  if (!profile || !prs) return null

  if (isDesktop) {
    return (
      <AthleteLayout>
        <ProgressieDesktop profile={profile} prs={prs} navigate={navigate} />
      </AthleteLayout>
    )
  }

  const lopen = prs.filter((p) => p.category === 'lopen')
  const kracht = prs.filter((p) => p.category === 'kracht')
  const calc = kracht.find((p) => p.exerciseName === calcExercise)
  const calcBase = calc ? parseNumeric(calc.value) : null

  return (
    <AthleteLayout>
      <div className="px-6 pt-12 text-ink">
        <TopBar title="Progressie" subtitle={`${profile.name}${profile.discipline ? ` · ${profile.discipline}` : ''}`} />

        <div className="mt-2 flex overflow-hidden rounded-lg border border-line">
          <button type="button" onClick={() => setTab('lopen')} className={`flex-1 py-2 text-sm font-semibold ${tab === 'lopen' ? 'bg-white text-ink' : 'bg-subtle text-muted'}`}>
            Lopen
          </button>
          <button type="button" onClick={() => setTab('kracht')} className={`flex-1 py-2 text-sm font-semibold ${tab === 'kracht' ? 'bg-white text-ink' : 'bg-subtle text-muted'}`}>
            Kracht
          </button>
        </div>

        {tab === 'lopen' ? (
          <>
            <p className="mt-6 text-xs font-semibold text-muted">PERSOONLIJKE RECORDS</p>
            <div className="mt-2 flex gap-2">
              {lopen.slice(0, 3).map((pr) => (
                <div key={pr.exerciseName} className="flex-1 rounded-lg bg-card p-3 text-center">
                  <span className="block text-xs text-muted">{pr.exerciseName}</span>
                  <span className="block font-heading text-lg font-bold">{pr.value}</span>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => navigate('/prs')} className="mt-3 block text-sm font-semibold text-accent-text">
              PR&apos;s toevoegen of bewerken
            </button>

            {profile.kmPerWeek.some((w) => w.km > 0) && (
              <div className="mt-6 rounded-lg bg-card p-3">
                <div className="flex items-baseline justify-between">
                  <p className="font-semibold">Kilometers per week</p>
                  <p className="text-xs text-muted">km · voor 800m+</p>
                </div>
                <div className="mt-4 flex items-end gap-2" style={{ height: 96 }}>
                  {profile.kmPerWeek.map((w, i) => {
                    const max = Math.max(...profile.kmPerWeek.map((x) => x.km), 1)
                    const isLast = i === profile.kmPerWeek.length - 1
                    return (
                      <div key={w.week} className="flex flex-1 flex-col items-center gap-1">
                        <span className="text-xs font-semibold">{w.km}</span>
                        <div
                          className={`w-full rounded ${isLast ? 'bg-accent' : 'bg-chip'}`}
                          style={{ height: Math.max(4, (w.km / max) * 64) }}
                        />
                        <span className="text-xs text-muted">{w.week}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/week/eerder')}
              className="mt-6 block w-full rounded-lg border border-line p-3 text-left font-semibold text-accent-text"
            >
              Al je eerdere trainingen ›
            </button>
          </>
        ) : (
          <>
            <p className="mt-6 text-xs font-semibold text-muted">1RM (MAX. 1 HERHALING) · RECORDS</p>
            <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
              {kracht.map((pr) => (
                <div key={pr.exerciseName} className="p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{pr.exerciseName}</span>
                    <span className="font-bold">{pr.value}</span>
                  </div>
                  <span className="block text-xs text-muted">{pr.isEstimated ? 'Geschat' : 'Getest'}</span>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => navigate('/prs')} className="mt-3 block text-sm font-semibold text-accent-text">
              1RM toevoegen of bewerken
            </button>

            {kracht.length > 0 && (
              <div className="mt-6 rounded-lg bg-card p-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-subtle" aria-hidden="true">
                    🧮
                  </span>
                  <span>
                    <span className="block font-semibold">Rekenhulp</span>
                    <span className="block text-xs text-muted">Van je 1RM naar een percentage</span>
                  </span>
                </div>

                <select
                  value={calcExercise ?? ''}
                  onChange={(e) => setCalcExercise(e.target.value)}
                  className="mt-3 w-full rounded-lg border border-line bg-white p-2 text-sm"
                >
                  {kracht.map((pr) => (
                    <option key={pr.exerciseName} value={pr.exerciseName}>
                      {pr.exerciseName} · 1RM {pr.value}
                    </option>
                  ))}
                </select>

                {calcBase !== null && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {PERCENTAGES.map((pct) => (
                      <Chip key={pct} label={`${pct}% → ${Math.round((calcBase * pct) / 100 / 2.5) * 2.5} kg`} selected={pct === 85} />
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs text-muted">Afgerond op 2,5 kg. Staat er een % in je schema, dan rekent de app dit al voor je uit.</p>
              </div>
            )}
          </>
        )}
      </div>
    </AthleteLayout>
  )
}
