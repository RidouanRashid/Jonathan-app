import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { openChatWith } from '../../lib/chat'
import { DAY_NAMES, isoWeekKey, startOfIsoWeek, toDateKey } from '../../lib/isoWeek'

interface WeekTraining {
  id: number
  title: string
  date: string
  status: 'gepubliceerd' | 'afgelast'
  completionStatus: string | null
}

const WEEK_STATUS_TAG: Record<string, { label: string; variant: 'accent' | 'success' | 'neutral' }> = {
  gedaan: { label: 'Gedaan', variant: 'success' },
  deels: { label: 'Deels', variant: 'accent' },
  gestopt: { label: 'Gestopt', variant: 'accent' },
  afgemeld: { label: 'Afgemeld', variant: 'neutral' },
}

// Gedeeld rechterpaneel voor de niet-training-staten (9.5/9.12/9.13): toont dezelfde
// "Deze week"-lijst als VandaagWeekDesktop.tsx (9.6), hier hergebruikt i.p.v. verdubbeld.
function WeekSidePanel({ title }: { title: string }) {
  const [week, setWeek] = useState<WeekTraining[]>([])

  useEffect(() => {
    apiFetch<{ trainings: WeekTraining[] }>(`/athlete/trainings?week=${isoWeekKey(new Date())}`).then((res) => setWeek(res.trainings))
  }, [])

  const monday = startOfIsoWeek(new Date())
  const todayKey = toDateKey(new Date())
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    const dateStr = toDateKey(d)
    return { label: `${DAY_NAMES[i]} ${d.getDate()}`, dateStr, training: week.find((t) => t.date === dateStr) }
  }).filter((d) => d.dateStr >= todayKey)

  return (
    <div className="flex w-[460px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
      <p className="font-heading text-base font-bold">{title}</p>
      {days.map((d) => (
        <div key={d.dateStr} className="flex items-center gap-2.5 border-t border-divider py-[11px] first:border-t-0 first:pt-0">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{d.label}</span>
            <span className="block text-xs text-muted">{d.training?.title ?? 'Rust'}</span>
          </span>
          {d.training &&
            (d.training.status === 'afgelast' ? (
              <Tag label="Afgelast" variant="neutral" />
            ) : (
              <Tag
                label={WEEK_STATUS_TAG[d.training.completionStatus ?? '']?.label ?? 'Gepland'}
                variant={WEEK_STATUS_TAG[d.training.completionStatus ?? '']?.variant ?? 'neutral'}
              />
            ))}
        </div>
      ))}
    </div>
  )
}

// 9.5 "Vandaag – wachten op coach" (node 206:2699). Figma's "Herinnering sturen"-knop is
// niet gebouwd: er bestaat geen endpoint om de coach een herinnering te sturen over een
// openstaand koppelverzoek. "Demo: Mark accepteert" is een Figma-prototype-link, geen
// echte functie.
export function WachtenOpCoachDesktop({ coachName, navigate }: { coachName: string | null; navigate: ReturnType<typeof useNavigate> }) {
  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <h1 className="font-heading text-[28px] font-bold">Vandaag</h1>
      <div className="mt-4 flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-line bg-card p-10 text-center">
        <div className="flex max-w-[420px] flex-col items-center gap-3.5">
          <Avatar name={coachName ?? '?'} size={64} />
          <p className="font-heading text-2xl font-bold">Wachten op {coachName ?? 'je coach'}</p>
          <p className="text-[15px] text-muted-2">
            Je koppelverzoek is verstuurd. Zodra {coachName?.split(' ')[0] ?? 'je coach'} accepteert, zie je hier je trainingen.
          </p>
          <Button variant="outline" onClick={() => navigate('/coach-zoeken')}>
            Andere coach zoeken
          </Button>
        </div>
      </div>
    </div>
  )
}

// 9.12 "Vandaag – rustdag" (node 206:2996).
export function RustdagDesktop({ nextTraining }: { nextTraining: { title: string; date: string; time: string | null } | null }) {
  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <p className="text-sm text-muted-2">{new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="font-heading text-[28px] font-bold">Vandaag</h1>
      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex flex-1 flex-col items-center justify-center gap-3.5 rounded-2xl border border-line bg-card p-10 text-center">
          <p className="font-heading text-4xl font-bold">Rustdag</p>
          <p className="text-[15px] text-muted-2">
            Geen training vandaag.
            {nextTraining
              ? ` Volgende: ${new Date(nextTraining.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}${nextTraining.time ? ` · ${nextTraining.time.slice(0, 5)}` : ''} · ${nextTraining.title}`
              : ''}
          </p>
        </div>
        <WeekSidePanel title="Deze week" />
      </div>
    </div>
  )
}

// 9.13 "Vandaag – afgelast" (node 204:2696).
export function AfgelastDesktop({
  training,
  navigate,
}: {
  training: { title: string; time: string | null; cancelMessage: string | null; coachId: number; coachName: string | null }
  navigate: ReturnType<typeof useNavigate>
}) {
  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <h1 className="font-heading text-[28px] font-bold">Vandaag</h1>
      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex flex-1 flex-col gap-3.5 rounded-2xl border border-line bg-card p-7">
          <Tag label="Afgelast" variant="accent" />
          <p className="font-heading text-[34px] font-bold text-muted line-through">{training.title}</p>
          {training.time && <p className="text-[15px] text-muted-2">{training.time.slice(0, 5)}</p>}
          {training.cancelMessage && (
            <div className="flex items-center gap-3 rounded-[14px] bg-bg px-4 py-3.5">
              <Avatar name={training.coachName ?? '?'} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{training.coachName}</span>
                <span className="block text-xs text-muted">&quot;{training.cancelMessage}&quot;</span>
              </span>
            </div>
          )}
          <Button variant="outline" onClick={() => openChatWith(training.coachId, navigate)}>
            Vraag stellen in chat
          </Button>
        </div>
        <WeekSidePanel title="Rest van de week" />
      </div>
    </div>
  )
}

// 9.31 "Vandaag – wachten op ouder" (node 254:3858). Figma's eigen training-kaart linkt naar
// "4.3"/de normale weergave — net als elders in dit Figma-bestand is dat een prototype-only
// demo-link, geen echte uitweg uit de beperking, dus hier bewust niet klikbaar gemaakt.
export function WachtenOpOuderDesktop({
  training,
  onResend,
  resent,
}: {
  training: { title: string; time: string | null; coachName: string | null }
  onResend: () => void
  resent: boolean
}) {
  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <h1 className="font-heading text-[28px] font-bold">Vandaag</h1>
      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex flex-1 flex-col gap-3.5 rounded-2xl border border-line bg-card p-7">
          <div className="flex items-center gap-3 rounded-[14px] bg-accent-soft px-4 py-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card" aria-hidden="true">✉</span>
            <span className="flex-1">
              <span className="block text-sm font-semibold text-accent-text">Je ouder heeft nog niet gereageerd</span>
              <span className="block text-xs text-muted">Tot dan kun je je schema zien en afronden</span>
            </span>
          </div>

          <div className="rounded-[14px] bg-bg px-4 py-3.5">
            <p className="text-xs font-bold text-accent">{training.time?.slice(0, 5)} · Baan</p>
            <p className="font-heading text-xl font-bold">{training.title}</p>
            {training.coachName && <p className="text-sm text-muted-2">{training.coachName}</p>}
          </div>

          <p className="text-xs font-bold uppercase tracking-wide text-muted">Na akkoord van je ouder</p>
          <div className="divide-y divide-divider rounded-[14px] border border-line">
            <div className="flex items-center gap-2.5 px-3.5 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-subtle" aria-hidden="true">🔒</span>
              <span className="text-sm font-semibold text-muted-2">Chat met {training.coachName?.split(' ')[0] ?? 'je coach'}</span>
            </div>
            <div className="flex items-center gap-2.5 px-3.5 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-subtle" aria-hidden="true">🔒</span>
              <span>
                <span className="block text-sm font-semibold text-muted-2">Klacht of ziekmelding</span>
                <span className="block text-xs text-muted">Afmelden kan wel, zonder reden</span>
              </span>
            </div>
          </div>

          <button type="button" onClick={onResend} className="text-left text-[13px] font-bold text-accent">
            {resent ? 'Mail opnieuw verstuurd naar je ouder' : 'Mail opnieuw sturen naar je ouder'}
          </button>
        </div>
        <WeekSidePanel title="Deze week" />
      </div>
    </div>
  )
}

// Geen apart Figma-nummer voor "afgemeld" in sectie 9 (wel 9.5/9.12/9.13) — qua opzet
// hergebruikt dit dezelfde kaart + "Deze week"-paneel structuur als die drie, consistent
// gehouden i.p.v. losstaand ontworpen.
export function AfgemeldDesktop({
  signoffReason,
  lateMinutes,
  trainingTitle,
  trainingId,
  coachId,
  coachName,
  navigate,
  onUndo,
}: {
  signoffReason: 'ziek' | 'kan_niet' | 'later' | null
  lateMinutes: number | null
  trainingTitle: string
  trainingId: number
  coachId: number
  coachName: string | null
  navigate: ReturnType<typeof useNavigate>
  onUndo: () => void
}) {
  const SIGNOFF_LABEL: Record<string, string> = { ziek: 'ziek', kan_niet: 'kan niet', later: 'kom later' }
  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <h1 className="font-heading text-[28px] font-bold">Vandaag</h1>
      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex flex-1 flex-col gap-3.5 rounded-2xl border border-line bg-card p-7">
          <p className="font-heading text-2xl font-bold">
            Afgemeld: {signoffReason === 'later' && lateMinutes ? `kom later (+${lateMinutes} min)` : SIGNOFF_LABEL[signoffReason ?? ''] ?? signoffReason}
          </p>
          <p className="text-[15px] text-muted-2">{trainingTitle}</p>
          {coachName && <p className="text-xs text-muted">{coachName} heeft het bericht</p>}
          <Button
            variant="outline"
            onClick={async () => {
              await apiFetch(`/trainings/${trainingId}/signout`, { method: 'DELETE' })
              onUndo()
            }}
          >
            Ongedaan maken
          </Button>
          <button type="button" onClick={() => openChatWith(coachId, navigate)} className="flex min-h-9 items-center gap-1.5 text-[13px] font-bold text-accent">
            Iets toevoegen? Stuur een bericht
          </button>
        </div>
        <WeekSidePanel title="Deze week" />
      </div>
    </div>
  )
}
