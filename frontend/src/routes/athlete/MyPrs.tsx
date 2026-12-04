import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { apiFetch } from '../../lib/api'
import { AthleteLayout } from './AthleteLayout'
import { MyPrsDesktop } from './MyPrsDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface Pr {
  exerciseName: string
  category: 'lopen' | 'kracht' | null
  value: string
  isEstimated: boolean
  achievedAt: string | null
}

// Figma 5.12 "Mijn PR's" (node 88:943).
export function MyPrs() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [prs, setPrs] = useState<Pr[] | null>(null)

  useEffect(() => {
    apiFetch<{ prs: Pr[] }>('/prs').then((res) => setPrs(res.prs))
  }, [])

  if (!prs) return null

  if (isDesktop) {
    return (
      <AthleteLayout>
        <MyPrsDesktop prs={prs} navigate={navigate} />
      </AthleteLayout>
    )
  }

  const lopen = prs.filter((p) => p.category === 'lopen')
  const kracht = prs.filter((p) => p.category === 'kracht')
  const overig = prs.filter((p) => p.category === null)

  function Group({ title, items }: { title: string; items: Pr[] }) {
    if (items.length === 0) return null
    return (
      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">{title}</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          {items.map((pr) => (
            <div key={pr.exerciseName} className="p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{pr.exerciseName}</span>
                <span className="font-bold">{pr.value}</span>
              </div>
              <span className="block text-xs text-muted">
                {pr.isEstimated ? 'Geschat' : 'Getest'}
                {pr.achievedAt ? ` · ${new Date(pr.achievedAt).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}` : ''}
              </span>
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Mijn PR's" subtitle="Via Progressie · gebruikt voor het omrekenen" onBack={() => navigate(-1)} />

      <Group title="LOPEN" items={lopen} />
      <Group title="KRACHT · 1RM = MAX. 1 HERHALING" items={kracht} />
      <Group title="OVERIG" items={overig} />

      <div className="mt-6 rounded-lg bg-ink p-4 text-xs text-white">
        <p className="font-semibold uppercase text-muted">Zo rekent de app</p>
        <p className="mt-2">400m op 80% → 55,40 ÷ 0,80 = 69,3 s</p>
        <p>Back squat 50% van 100 kg = 50 kg</p>
        <p className="mt-2 text-muted">Kracht wordt afgerond op 2,5 kg.</p>
      </div>

      <button
        type="button"
        onClick={() => navigate('/pr/invullen')}
        className="mt-6 block w-full rounded-[14px] bg-accent p-4 text-center text-[15px] font-bold text-white"
      >
        + PR toevoegen
      </button>
    </div>
  )
}
