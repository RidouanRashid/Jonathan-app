import type { useNavigate } from 'react-router-dom'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'

interface Pr {
  exerciseName: string
  category: 'lopen' | 'kracht' | null
  value: string
  isEstimated: boolean
  achievedAt: string | null
}

const todayKey = new Date().toISOString().slice(0, 10)

// 9.19 "Mijn PR's" (node 205:2450): laptop/web legt Baan/Kracht als panelen naast elkaar
// neer i.p.v. gestapelde secties. Figma's derde paneel ("400m · verloop", een maandelijkse
// trendgrafiek) is niet gebouwd: GET /prs bewaart bewust alleen de nieuwste PR per oefening
// ("Per oefening alleen de meest recente PR", zie PrController::index()) — een
// trendgrafiek vraagt om PR-geschiedenis die nergens wordt bijgehouden, en zelf bepalen wat
// "beste per maand" betekent (lager = beter bij lopen, hoger bij kracht) zou een nieuwe
// functie zijn, geen desktop-retrofit. "+ Wedstrijd of PR invullen" in Figma wijst naar 9.20,
// dat een specifieke trainingId nodig heeft; hier blijft de knop op de bestaande generieke
// /pr/invullen-route staan, zelfde als mobiel se "+ PR toevoegen".
export function MyPrsDesktop({ prs, navigate }: { prs: Pr[]; navigate: ReturnType<typeof useNavigate> }) {
  const lopen = prs.filter((p) => p.category === 'lopen')
  const kracht = prs.filter((p) => p.category === 'kracht')
  const overig = prs.filter((p) => p.category === null)

  function Panel({ title, items }: { title: string; items: Pr[] }) {
    if (items.length === 0) return null
    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
        <p className="font-heading text-base font-bold">{title}</p>
        {items.map((pr) => {
          const isNew = pr.achievedAt === todayKey
          return (
            <div key={pr.exerciseName} className="flex items-center gap-2.5 border-t border-divider py-[11px] first:border-t-0 first:pt-0">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{pr.exerciseName}</span>
                <span className="block text-xs text-muted">
                  {pr.value}
                  {pr.achievedAt ? ` · ${new Date(pr.achievedAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                  {pr.isEstimated ? ' · geschat' : ''}
                </span>
              </span>
              {isNew && <Tag label="Nieuw" variant="success" />}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">Persoonlijke records</p>
          <h1 className="font-heading text-[28px] font-bold">Mijn PR&apos;s</h1>
        </div>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Terug
        </Button>
        <Button variant="primary" onClick={() => navigate('/pr/invullen')}>
          + PR toevoegen
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <Panel title="Baan" items={lopen} />
        <Panel title="Kracht · 1RM" items={kracht} />
        <Panel title="Overig" items={overig} />
      </div>
    </div>
  )
}
