import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { SchemaRow } from '../../components/SchemaRow'
import { apiFetch } from '../../lib/api'
import { openChatWith } from '../../lib/chat'
import { useAuth } from '../../lib/AuthContext'
import { toDateKey } from '../../lib/isoWeek'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { AthleteLayout } from './AthleteLayout'
import { VandaagWeekDesktop } from './VandaagWeekDesktop'
import { AfgelastDesktop, AfgemeldDesktop, RustdagDesktop, WachtenOpCoachDesktop, WachtenOpOuderDesktop } from './VandaagStatesDesktop'
import { JeBent16 } from './JeBent16'
import { getPendingCompletions } from '../../lib/offlineQueue'

interface SchemaRowData {
  schemaRowId: number
  seriesLabel: string | null
  volume: string | null
  intensity: string | null
  rest: string | null
  action: string | null
  note: string | null
}
interface ExerciseData {
  name: string
  rows: SchemaRowData[]
}
interface BlockData {
  title: string
  blockType: 'baan' | 'kracht' | 'warming_up' | 'notitie'
  subtitle: string | null
  exercises: ExerciseData[]
  reconciledNote: string | null
}
interface TrainingDetail {
  id: number
  title: string
  date: string
  time: string | null
  endTimeEstimate: string | null
  location: string | null
  isCompetition: boolean
  coachId: number
  expectedEffort: number | null
  coachName: string | null
  blocks: BlockData[]
}
interface NextTraining {
  id: number
  title: string
  date: string
  time: string | null
  location: string | null
}
interface Openstaand {
  trainingId: number
  title: string
  date: string
}

type TodayResponse = { awaitingParentConsent: boolean } & (
  | { state: 'wachten_op_coach'; pendingLinkId: number | null; coachName: string | null }
  | { state: 'rust'; nextTraining: NextTraining | null; openstaand: Openstaand | null }
  | {
      state: 'afgelast'
      training: {
        id: number
        title: string
        time: string | null
        cancelReason: string | null
        cancelMessage: string | null
        coachId: number
        coachName: string | null
      }
      nextTraining: NextTraining | null
    }
  | {
      state: 'afgemeld'
      signoffReason: 'ziek' | 'kan_niet' | 'later' | null
      lateMinutes: number | null
      trainingId: number
      trainingTitle: string
      coachId: number
      coachName: string | null
      submittedAt: string
      nextTraining: NextTraining | null
    }
  | { state: 'voor_de_training' | 'na_de_training'; training: TrainingDetail; openstaand: Openstaand | null }
)

const SIGNOFF_LABEL: Record<string, string> = { ziek: 'ziek', kan_niet: 'kan niet', later: 'kom later' }

function dayLabel(dateStr: string): string {
  const d = new Date(dateStr)
  const isToday = toDateKey(d) === toDateKey(new Date())
  const prefix = isToday ? 'Vandaag' : d.toLocaleDateString('nl-NL', { weekday: 'short' })
  return `${prefix} · ${d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}`
}

function countdownLabel(date: string, time: string | null): string {
  if (!time) return ''
  const start = new Date(`${date}T${time}`)
  const diffMs = start.getTime() - Date.now()
  if (diffMs <= 0) return 'Afgelopen'
  const hours = Math.round(diffMs / 3_600_000)
  if (hours >= 1) return `Over ${hours} uur`
  return `Over ${Math.max(1, Math.round(diffMs / 60_000))} min`
}

const TODAY_CACHE_KEY = 'coach-atleet:vandaag-cache'

const JE_BENT_16_KEY = 'coach-atleet:je-bent-16-gezien'

// Figma 1.15 "Je bent 16": `parentConsentAt` niet-null betekent dat deze atleet ooit als
// minderjarige registreerde en een ouder akkoord gaf (zie 1.11/OnboardingController) — zodra
// `birthDate` nu >=16 jaar aangeeft, is dit hét transitiemoment, ongeacht of de atleet net
// vandaag of al eerder 16 werd (geen exacte-verjaardag-check nodig dankzij de
// localStorage-dismiss hieronder: eenmaal gezien, nooit meer).
function isJeBent16Moment(user: ReturnType<typeof useAuth>['user']): boolean {
  if (!user || !user.birthDate || !user.parentConsentAt) return false
  const age = (Date.now() - new Date(user.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
  return age >= 16
}

export function Vandaag() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [showJeBent16, setShowJeBent16] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    if (isJeBent16Moment(user) && localStorage.getItem(JE_BENT_16_KEY) !== String(user?.id)) {
      setShowJeBent16(true)
    }
  }, [user])

  // 5.17 "Opgeslagen – offline": zodra er nog iets in de lokale wachtrij staat (bv. na het
  // sluiten en heropenen van de app terwijl de sync nog niet is gelukt), een klein, overal
  // zichtbaar linkje naar de volledige wachtrij — i.p.v. alleen de eenmalige melding direct
  // na het offline afronden zelf (OpgeslagenOffline.tsx).
  useEffect(() => {
    const check = () => setPendingCount(getPendingCompletions().length)
    const onOnline = () => setTimeout(check, 2000)
    check()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])

  return (
    <>
      {pendingCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('/afronden/opgeslagen')}
          className="block w-full bg-chip px-6 py-2 text-left text-xs font-semibold text-ink"
        >
          📵 {pendingCount} opgeslagen, wacht op internet ›
        </button>
      )}
      <VandaagContent />
      {showJeBent16 && (
        <JeBent16
          onDismiss={() => {
            if (user) localStorage.setItem(JE_BENT_16_KEY, String(user.id))
            setShowJeBent16(false)
          }}
        />
      )}
    </>
  )
}

function VandaagContent() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isDesktop = useIsDesktop()
  const [data, setData] = useState<TodayResponse | null>(null)
  const [isOffline, setIsOffline] = useState(false)
  const [parentMailResent, setParentMailResent] = useState(false)

  function refresh() {
    apiFetch<TodayResponse>('/athlete/today')
      .then((res) => {
        setData(res)
        setIsOffline(false)
        localStorage.setItem(TODAY_CACHE_KEY, JSON.stringify(res))
      })
      .catch((error) => {
        // 4.13 "zonder internet": geen verbinding, maar het laatst opgehaalde schema staat
        // nog lokaal — toon dat met een duidelijke offline-banner i.p.v. een lege pagina.
        if (!(error instanceof TypeError)) throw error
        const cached = localStorage.getItem(TODAY_CACHE_KEY)
        if (cached) {
          setData(JSON.parse(cached) as TodayResponse)
          setIsOffline(true)
        }
      })
  }

  useEffect(refresh, [])

  if (!data) return null

  // 4.19/9.31 "Vandaag – wachten op ouder": alleen voor de dagelijkse hoofdcase (een training
  // vandaag) — bij rust/wachten-op-coach/afgelast/afgemeld blijft die staat's eigen scherm
  // leidend, dit is geen aparte state in de API maar een extra vlag bovenop de bestaande.
  if (data.awaitingParentConsent && (data.state === 'voor_de_training' || data.state === 'na_de_training')) {
    const resend = () => apiFetch('/onboarding/consent/parent/resend', { method: 'POST' }).then(() => setParentMailResent(true))
    if (isDesktop) {
      return (
        <AthleteLayout>
          <WachtenOpOuderDesktop training={data.training} onResend={resend} resent={parentMailResent} />
        </AthleteLayout>
      )
    }
    return <AthleteLayout>{renderWachtenOpOuder(data.training, resend, parentMailResent)}</AthleteLayout>
  }

  if (isDesktop) {
    if (data.state === 'voor_de_training' || data.state === 'na_de_training') {
      return (
        <AthleteLayout>
          <VandaagWeekDesktop training={data.training} navigate={navigate} onSubmitted={refresh} />
        </AthleteLayout>
      )
    }
    if (data.state === 'wachten_op_coach') {
      return (
        <AthleteLayout>
          <WachtenOpCoachDesktop coachName={data.coachName} navigate={navigate} />
        </AthleteLayout>
      )
    }
    if (data.state === 'rust') {
      return (
        <AthleteLayout>
          <RustdagDesktop nextTraining={data.nextTraining} />
        </AthleteLayout>
      )
    }
    if (data.state === 'afgelast') {
      return (
        <AthleteLayout>
          <AfgelastDesktop training={data.training} navigate={navigate} />
        </AthleteLayout>
      )
    }
    if (data.state === 'afgemeld') {
      return (
        <AthleteLayout>
          <AfgemeldDesktop
            signoffReason={data.signoffReason}
            lateMinutes={data.lateMinutes}
            trainingTitle={data.trainingTitle}
            trainingId={data.trainingId}
            coachId={data.coachId}
            coachName={data.coachName}
            navigate={navigate}
            onUndo={refresh}
          />
        </AthleteLayout>
      )
    }
  }

  return <AthleteLayout>{renderVandaag(data, navigate, user, setData, isOffline)}</AthleteLayout>
}

// Figma 4.19 "Vandaag – wachten op ouder" (node 249:2784). Figma's eigen training-kaart
// linkt naar "4.3" (de normale weergave) — net als elders in dit Figma-bestand is dat een
// prototype-only demo-link, geen echte uitweg uit de beperking, dus hier bewust niet
// klikbaar gemaakt.
function renderWachtenOpOuder(training: TrainingDetail, onResend: () => void, resent: boolean) {
  return (
    <div className="min-h-screen bg-bg px-6 pb-24 text-ink">
      <TopBar title="Vandaag" subtitle={dayLabel(training.date)} />

      <div className="mt-4 flex items-center gap-3 rounded-lg bg-accent-soft p-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card" aria-hidden="true">✉</span>
        <span className="flex-1">
          <span className="block text-sm font-semibold text-accent-text">Je ouder heeft nog niet gereageerd</span>
          <span className="block text-xs text-muted">Tot dan kun je je schema zien en afronden</span>
        </span>
      </div>

      <div className="mt-3 rounded-lg bg-card p-4">
        <p className="text-xs font-bold text-accent">{training.time?.slice(0, 5)} · Baan</p>
        <p className="font-heading text-xl font-bold">{training.title}</p>
        {training.coachName && <p className="text-sm text-muted-2">{training.coachName}</p>}
      </div>

      <p className="mt-4 text-xs font-bold uppercase tracking-wide text-muted">Na akkoord van je ouder</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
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

      <button type="button" onClick={onResend} className="mt-4 block w-full text-center text-sm font-semibold text-accent">
        {resent ? 'Mail opnieuw verstuurd naar je ouder' : 'Mail opnieuw sturen naar je ouder'}
      </button>
    </div>
  )
}

function renderVandaag(
  data: TodayResponse,
  navigate: ReturnType<typeof useNavigate>,
  user: ReturnType<typeof useAuth>['user'],
  setData: (d: TodayResponse) => void,
  isOffline: boolean,
) {
  if (data.state === 'wachten_op_coach') {
    return (
      <div className="min-h-screen bg-bg px-6 pb-24 text-ink">
        <TopBar title="Vandaag" subtitle={`Welkom, ${user?.name.split(' ')[0] ?? ''}`} />

        <div className="mt-4 rounded-lg bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="font-bold">Wacht op {data.coachName ?? 'je coach'}</span>
            <Tag label="Verstuurd" variant="neutral" />
          </div>
          <p className="mt-1 text-sm text-muted">
            Zodra hij je verzoek accepteert, staat je schema hier. Je krijgt een melding.
          </p>
        </div>

        <p className="mt-6 text-xs font-semibold text-muted">ALVAST HANDIG</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          <button type="button" onClick={() => navigate('/pr/invullen')} className="block w-full p-3 text-left">
            <span className="block font-semibold">Vul je PR&apos;s in</span>
            <span className="block text-xs text-muted">Dan rekent de app je tijden en gewichten uit</span>
          </button>
          <button
            type="button"
            onClick={() => Notification?.requestPermission?.()}
            className="block w-full p-3 text-left"
          >
            <span className="block font-semibold">Meldingen aanzetten</span>
            <span className="block text-xs text-muted">Zo mis je geen nieuw schema</span>
          </button>
        </div>

        <button type="button" onClick={() => navigate('/coach-zoeken')} className="mt-4 block text-sm font-semibold text-accent-text">
          Verzoek intrekken of andere coach kiezen
        </button>
      </div>
    )
  }

  if (data.state === 'rust') {
    return (
      <div className="min-h-screen bg-bg px-6 pb-24 text-ink">
        <TopBar title="Vandaag" subtitle={dayLabel(toDateKey(new Date()))} />

        <div className="mt-4 rounded-2xl bg-subtle p-8 text-center">
          <p className="text-2xl" aria-hidden="true">🌙</p>
          <p className="mt-2 font-heading text-xl font-bold">Rustdag</p>
          <p className="mt-1 text-sm text-muted">Geen training vandaag. Herstel hoort ook bij trainen.</p>
        </div>

        {data.nextTraining && <NextTrainingCard next={data.nextTraining} navigate={navigate} />}
      </div>
    )
  }

  if (data.state === 'afgelast') {
    return (
      <div className="min-h-screen bg-bg px-6 pb-24 text-ink">
        <TopBar title="Vandaag" subtitle={dayLabel(toDateKey(new Date()))} />

        <div className="mt-4 rounded-lg border border-warn-line bg-warn-soft p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white" aria-hidden="true">✕</span>
            <span>
              <span className="block font-bold">Afgelast{data.training.cancelReason ? `: ${data.training.cancelReason}` : ''}</span>
              <span className="block text-sm">
                {data.training.title} · {data.training.time?.slice(0, 5)}
              </span>
            </span>
          </div>
          {data.training.cancelMessage && (
            <p className="mt-2 text-sm italic">
              &ldquo;{data.training.cancelMessage}&rdquo; {data.training.coachName && `– ${data.training.coachName.split(' ')[0]}`}
            </p>
          )}
        </div>

        {data.nextTraining && <NextTrainingCard next={data.nextTraining} navigate={navigate} />}

        <button
          type="button"
          onClick={() => openChatWith(data.training.coachId, navigate)}
          className="mt-4 block w-full rounded-lg bg-card p-3 text-left font-semibold text-accent-text"
        >
          Vraag stellen aan je coach
        </button>
      </div>
    )
  }

  if (data.state === 'afgemeld') {
    return (
      <div className="min-h-screen bg-bg px-6 pb-24 text-ink">
        <TopBar title="Vandaag" subtitle={dayLabel(toDateKey(new Date()))} />

        <div className="mt-4 rounded-lg bg-card p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-success-soft" aria-hidden="true">✓</span>
            <span>
              <span className="block font-bold">
                Afgemeld: {data.signoffReason === 'later' && data.lateMinutes ? `kom later (+${data.lateMinutes} min)` : SIGNOFF_LABEL[data.signoffReason ?? ''] ?? data.signoffReason}
              </span>
              {data.coachName && (
                <span className="block text-xs text-muted">
                  {data.coachName} heeft het bericht · {new Date(data.submittedAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </span>
          </div>
          <Button
            variant="outline"
            className="mt-4 w-full"
            onClick={async () => {
              await apiFetch(`/trainings/${data.trainingId}/signout`, { method: 'DELETE' })
              apiFetch<TodayResponse>('/athlete/today').then(setData)
            }}
          >
            Ongedaan maken
          </Button>
        </div>

        {data.nextTraining && <NextTrainingCard next={data.nextTraining} navigate={navigate} />}

        <button
          type="button"
          onClick={() => openChatWith(data.coachId, navigate)}
          className="mt-4 block w-full rounded-lg bg-card p-3 text-left font-semibold text-accent-text"
        >
          Iets toevoegen? Stuur een bericht
        </button>
      </div>
    )
  }

  const { training } = data
  const isAfter = data.state === 'na_de_training'

  return (
    <div className="min-h-screen bg-bg pb-24 text-ink dark:bg-dark-bg dark:text-dark-text">
      <div className="bg-ink px-6 pb-5 pt-12 text-white dark:bg-dark-bg">
        <div className="flex items-center justify-between text-xs text-muted dark:text-dark-muted">
          <span>{dayLabel(training.date)}</span>
          <span className="rounded-full bg-accent px-2 py-0.5 font-bold text-white dark:bg-dark-accent">
            {isAfter ? 'Afgelopen' : countdownLabel(training.date, training.time)}
          </span>
        </div>
        <p className="font-heading text-[26px] font-bold">{training.title}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <span className="rounded-lg bg-white/10 p-2">
            <span className="block text-muted dark:text-dark-muted">Start</span>
            <span className="block font-semibold">{training.time?.slice(0, 5) ?? '—'}</span>
          </span>
          <span className="rounded-lg bg-white/10 p-2">
            <span className="block text-muted dark:text-dark-muted">Klaar ±</span>
            <span className="block font-semibold">{training.endTimeEstimate?.slice(0, 5) ?? '—'}</span>
          </span>
          <span className="rounded-lg bg-white/10 p-2">
            <span className="block text-muted dark:text-dark-muted">Locatie</span>
            <span className="block font-semibold">{training.location ?? '—'}</span>
          </span>
        </div>
      </div>

      <div className="px-6">
        {isOffline && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-subtle p-3 text-sm">
            <span aria-hidden="true">📵</span>
            <span>Geen internet. Je schema is opgeslagen; afronden kan gewoon, we versturen later.</span>
          </div>
        )}

        {data.openstaand && !isAfter && (
          <button
            type="button"
            onClick={() => navigate('/nog-invullen')}
            className="mt-4 block w-full rounded-lg border border-warn-line bg-warn-soft p-3 text-left"
          >
            <span className="block text-sm font-bold">{dayLabel(data.openstaand.date)} · nog niet ingevuld</span>
            <span className="block text-xs">{data.openstaand.title} · tik om snel af te ronden</span>
          </button>
        )}

        {isAfter ? (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => navigate(training.isCompetition ? `/wedstrijd/afronden/${training.id}` : `/afronden/${training.id}`)}
              className="block w-full rounded-2xl bg-ink p-5 text-left text-white dark:bg-dark-card"
            >
              <span className="block font-heading text-xl font-bold">{training.isCompetition ? 'Wedstrijd gehad?' : 'Training klaar?'}</span>
              <span className="block text-sm text-muted dark:text-dark-muted">
                {training.isCompetition ? 'Vul je tijd in, dan checken we meteen je PR.' : 'Ging alles volgens schema? Dan ben je in 2 tikken klaar.'}
              </span>
            </button>

            <p className="mt-6 text-xs font-semibold text-muted dark:text-dark-muted">SCHEMA VAN VANDAAG</p>
            <div className="mt-2 divide-y divide-divider rounded-lg bg-card dark:divide-dark-divider dark:bg-dark-card">
              {training.blocks.map((block, i) => (
                <div key={i} className="p-3">
                  <span className="block font-semibold">{block.title}</span>
                  <span className="block text-xs text-muted dark:text-dark-muted">{block.subtitle}</span>
                </div>
              ))}
            </div>

            <Button
              variant="primary"
              className="mt-6 w-full"
              onClick={() => navigate(training.isCompetition ? `/wedstrijd/afronden/${training.id}` : `/afronden/${training.id}`)}
            >
              {training.isCompetition ? 'Wedstrijd afronden' : 'Training afronden'}
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {training.blocks.map((block, i) => (
              <div key={i} className="rounded-lg bg-card p-3 dark:bg-dark-card">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      block.blockType === 'warming_up' ? 'bg-success-soft' : block.blockType === 'baan' ? 'bg-accent-soft' : 'bg-subtle'
                    }`}
                    aria-hidden="true"
                  >
                    {block.blockType === 'warming_up' ? '🔥' : block.blockType === 'kracht' ? '🏋️' : '🏃'}
                  </span>
                  <span>
                    <span className="block font-semibold">{block.title}</span>
                    <span className="block text-xs text-muted dark:text-dark-muted">
                      {training.time?.slice(0, 5)} · {block.subtitle}
                    </span>
                  </span>
                </div>

                {block.exercises.length > 0 && (
                  <div className="mt-2">
                    <div className="dark:hidden">
                      <SchemaRow role="kop" oefening="Oefening" volume="Volume" doel="Doel" rust="Rust" />
                    </div>
                    {block.exercises.map((ex) =>
                      ex.rows.map((row, ri) => (
                        <div
                          key={ri}
                          className="flex items-center gap-2 border-t border-divider py-2 text-[13px] text-ink dark:border-dark-divider dark:text-dark-text"
                        >
                          <span className="flex-1">{ri === 0 ? ex.name : (row.seriesLabel ?? '')}</span>
                          <span className="w-14 text-right text-muted dark:text-dark-muted">{row.volume}</span>
                          <span className="w-[72px] text-right">{row.intensity}</span>
                          <span className="w-[52px] text-right text-muted dark:text-dark-muted">{row.rest}</span>
                        </div>
                      )),
                    )}
                  </div>
                )}

                {block.reconciledNote && (
                  <p className="mt-2 rounded bg-success-soft p-2 text-xs text-success-text">{block.reconciledNote}</p>
                )}
              </div>
            ))}

            <Button
              variant="outline"
              className="w-full dark:border-dark-divider dark:bg-dark-card dark:text-dark-text"
              onClick={() => navigate('/afmelden', { state: { trainingId: training.id } })}
            >
              Afmelden of klacht melden
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function NextTrainingCard({ next, navigate }: { next: NextTraining; navigate: ReturnType<typeof useNavigate> }) {
  const d = new Date(next.date)
  return (
    <div className="mt-6">
      <p className="text-xs font-semibold text-muted">VOLGENDE TRAINING</p>
      <button type="button" onClick={() => navigate('/week')} className="mt-2 flex w-full items-center gap-3 rounded-lg bg-card p-3 text-left">
        <span className="flex h-11 w-11 flex-col items-center justify-center rounded-lg bg-subtle text-xs font-bold">
          <span className="text-[10px] uppercase text-muted">{d.toLocaleDateString('nl-NL', { weekday: 'short' })}</span>
          {d.getDate()}
        </span>
        <span className="flex-1">
          <span className="block font-semibold">{next.title}</span>
          <span className="block text-xs text-muted">
            {next.time?.slice(0, 5)} {next.location ? `· ${next.location}` : ''}
          </span>
        </span>
        <span aria-hidden="true">›</span>
      </button>
    </div>
  )
}
