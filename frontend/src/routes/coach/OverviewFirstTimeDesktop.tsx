import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'

const STEPS: Array<{ n: number; title: string; body: string; cta: string; to: string; primary: boolean }> = [
  {
    n: 1,
    title: 'Maak een groep',
    body: 'Bijv. Sprintgroep. Groepen gebruik je bij plannen en in de presentie.',
    cta: 'Groep maken',
    to: '/groep/nieuw',
    primary: true,
  },
  {
    n: 2,
    title: 'Nodig je atleten uit',
    body: 'Deel een link of QR-code; wie zo binnenkomt staat direct in de groep.',
    cta: 'Uitnodigen',
    to: '/groep/nieuw',
    primary: false,
  },
  {
    n: 3,
    title: 'Plan je eerste training',
    body: 'Leeg, met een sjabloon of door een Excel-schema te uploaden.',
    cta: 'Training plannen',
    to: '/planning/sjabloon-kiezen',
    primary: false,
  },
]

// 8.5 "Eerste keer (coach)" (node 201:1805): 3 kolommen i.p.v. mobiel's verticale lijst.
// Zelfde trigger/logica als mobiel (Overview.tsx: 0 groepen én niet weggeklikt) — alleen
// deze layout is nieuw. "Uitnodigen" linkt, net als stap 1, naar /groep/nieuw: er bestaat
// geen groep om naar uit te nodigen vóórdat stap 1 is gedaan, zelfde als mobiel al deed.
export function OverviewFirstTimeDesktop({
  coachName,
  onDismiss,
  navigate,
}: {
  coachName: string
  onDismiss: () => void
  navigate: ReturnType<typeof useNavigate>
}) {
  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <p className="text-sm text-muted-2">Nog 3 stappen en je kunt beginnen</p>
      <h1 className="font-heading text-[28px] font-bold">Welkom, {coachName.split(' ')[0]}</h1>

      <div className="mt-4 flex flex-1 gap-4">
        {STEPS.map((s) => (
          <div key={s.n} className="flex flex-1 flex-col gap-3.5 rounded-2xl border border-line bg-card p-6">
            <div className={`flex size-11 items-center justify-center rounded-full text-lg font-bold ${s.primary ? 'bg-accent text-white' : 'bg-subtle text-ink-2'}`}>{s.n}</div>
            <p className="font-heading text-xl font-bold">{s.title}</p>
            <p className="text-sm text-muted-2">{s.body}</p>
            <Button variant={s.primary ? 'primary' : 'outline'} className="mt-auto w-full" onClick={() => navigate(s.to)}>
              {s.cta}
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-xl bg-card px-4 py-3">
        <span className="flex size-7 items-center justify-center rounded-full bg-success-soft" aria-hidden="true">
          ✓
        </span>
        <span>
          <span className="block text-sm font-semibold">Meldingen staan aan</span>
          <span className="block text-xs text-muted">Je hoort het direct bij een klacht</span>
        </span>
      </div>

      <button type="button" onClick={onDismiss} className="mt-3 self-center text-sm font-semibold text-muted">
        Ik kijk eerst rond
      </button>
    </div>
  )
}
