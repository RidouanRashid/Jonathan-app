import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'
import { toDateKey } from '../../lib/isoWeek'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { CoachLayout } from './CoachLayout'
import { OverviewFirstTimeDesktop } from './OverviewFirstTimeDesktop'

interface Overview {
  coachName: string
  actionNeeded: {
    complaints: Array<{ id: number; athleteName: string; bodyLocation: string; side: string; painLevel: number }>
    pendingLinkRequests: { count: number; names: string[] }
    notFilledCount: number
  }
  todayTrainings: Array<{ id: number; title: string; time: string | null; groupName: string | null; athleteCount: number }>
  stats: {
    filledTodayDone: number
    filledTodayTotal: number
    complaintsToday: number
    presencePercentage: number | null
    unreadMessages: number
  }
}
interface RecentCompletion {
  id: number
  status: string
  perceivedEffort: number | null
  note: string | null
  athleteName: string
  trainingTitle: string
  hasComplaint: boolean
}
const STATUS_LABEL: Record<string, string> = { gedaan: 'Gedaan', deels: 'Deels', gestopt: 'Gestopt', niet_gedaan: 'Niet gedaan' }

const DISMISS_KEY = 'coach-atleet:eerste-keer-weggeklikt'

// Figma 2.1 "Overzicht (coach)" (node 10:124) / 2.15 "Eerste keer, lege staat" (node
// 185:1259). Trigger: 0 groepen én niet eerder weggeklikt ("Ik kijk eerst rond",
// client-only onthouden — er is geen backend-veld voor nodig, zodra de coach een groep
// maakt verdwijnt dit scherm toch vanzelf).
export function Overview() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isDesktop = useIsDesktop()
  const [data, setData] = useState<Overview | null>(null)
  const [groupCount, setGroupCount] = useState<number | null>(null)
  const [recent, setRecent] = useState<RecentCompletion[]>([])
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === '1')

  useEffect(() => {
    apiFetch<Overview>('/coach/overview').then(setData)
    apiFetch<{ groups: unknown[] }>('/groups').then((res) => setGroupCount(res.groups.length))
    apiFetch<{ completions: RecentCompletion[] }>('/completions').then((res) =>
      setRecent(res.completions.filter((c) => c.status !== 'niet_ingevuld').slice(0, 3)),
    )
  }, [])

  const todayLabel = new Date().toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'long' })

  if (groupCount === 0 && !dismissed) {
    if (isDesktop) {
      return (
        <CoachLayout>
          <OverviewFirstTimeDesktop
            coachName={data?.coachName ?? user?.name ?? ''}
            onDismiss={() => {
              localStorage.setItem(DISMISS_KEY, '1')
              setDismissed(true)
            }}
            navigate={navigate}
          />
        </CoachLayout>
      )
    }
    return (
      <CoachLayout>
        <div className="px-6 pt-12 text-ink">
          <p className="text-sm text-muted">Nog 3 stappen en je kunt beginnen</p>
          <h1 className="font-heading text-2xl font-bold">Welkom, {(data?.coachName ?? user?.name ?? '').split(' ')[0]}</h1>
          <p className="mt-2 text-sm text-muted">Zo zet je de app in een paar minuten op.</p>

          <div className="mt-4 divide-y divide-divider rounded-lg bg-card">
            <button type="button" onClick={() => navigate('/groep/nieuw')} className="flex w-full items-center justify-between p-3 text-left">
              <span className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">1</span>
                <span>
                  <span className="block font-semibold">Maak een groep</span>
                  <span className="block text-xs text-muted">Bijv. Sprintgroep</span>
                </span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
            <button type="button" onClick={() => navigate('/groep/nieuw')} className="flex w-full items-center justify-between p-3 text-left">
              <span className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-subtle text-sm font-bold">2</span>
                <span>
                  <span className="block font-semibold">Nodig je atleten uit</span>
                  <span className="block text-xs text-muted">Met een link of QR-code</span>
                </span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/planning/sjabloon-kiezen', { state: { date: toDateKey(new Date()) } })}
              className="flex w-full items-center justify-between p-3 text-left"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-subtle text-sm font-bold">3</span>
                <span>
                  <span className="block font-semibold">Plan je eerste training</span>
                  <span className="block text-xs text-muted">Leeg of met een sjabloon</span>
                </span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-lg bg-card p-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-success-soft" aria-hidden="true">✓</span>
            <span>
              <span className="block font-semibold">Meldingen staan aan</span>
              <span className="block text-xs text-muted">Je hoort het direct bij een klacht</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              localStorage.setItem(DISMISS_KEY, '1')
              setDismissed(true)
            }}
            className="mt-4 block w-full text-center text-sm font-semibold text-muted"
          >
            Ik kijk eerst rond
          </button>
        </div>
      </CoachLayout>
    )
  }

  return (
    <CoachLayout>
      {!isDesktop && (
      <div className="px-6 pt-12 text-ink">
        <p className="text-sm text-muted">
          {todayLabel} · {data?.coachName ?? user?.name}
        </p>
        <h1 className="font-heading text-2xl font-bold">Overzicht</h1>

        <div className="mt-4 flex gap-2">
          <Button
            variant="primary"
            onClick={() => navigate('/planning/sjabloon-kiezen', { state: { date: toDateKey(new Date()) } })}
          >
            + Training
          </Button>
          <Button variant="outline" onClick={() => navigate('/upload')}>
            Uploaden
          </Button>
        </div>

        {data && (data.actionNeeded.complaints.length > 0 || data.actionNeeded.pendingLinkRequests.count > 0 || data.actionNeeded.notFilledCount > 0) && (
          <section className="mt-6">
            <p className="text-xs font-semibold text-muted">ACTIE NODIG</p>
            <div className="mt-2 flex flex-col gap-2">
              {data.actionNeeded.complaints.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigate(`/klacht/${c.id}`)}
                  className="flex items-center justify-between rounded-lg bg-card p-3 text-left"
                >
                  <span>
                    <span className="block font-semibold">{c.athleteName}</span>
                    <span className="block text-xs text-muted">
                      Klacht na training · {c.bodyLocation} {c.side !== 'n.v.t.' ? c.side : ''} · pijn {c.painLevel}/10
                    </span>
                  </span>
                  <Tag label="Nieuw" variant="accent" />
                </button>
              ))}

              {data.actionNeeded.pendingLinkRequests.count > 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/koppelverzoeken')}
                  className="rounded-lg bg-card p-3 text-left"
                >
                  <span className="block font-semibold">
                    {data.actionNeeded.pendingLinkRequests.count} koppelverzoeken
                  </span>
                  <span className="block text-xs text-muted">{data.actionNeeded.pendingLinkRequests.names.join(', ')}</span>
                </button>
              )}

              {data.actionNeeded.notFilledCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/afrondingen')}
                  className="rounded-lg bg-card p-3 text-left"
                >
                  <span className="block font-semibold">{data.actionNeeded.notFilledCount} trainingen niet ingevuld</span>
                  <span className="block text-xs text-muted">Herinnering gaat om 21:00 automatisch</span>
                </button>
              )}
            </div>
          </section>
        )}

        <section className="mt-6">
          <p className="text-xs font-semibold text-muted">VANDAAG GEPLAND</p>
          <div className="mt-2 flex flex-col gap-2">
            {data?.todayTrainings.length === 0 && <p className="text-sm text-muted">Niets gepland vandaag.</p>}
            {data?.todayTrainings.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => navigate(`/training/${t.id}/bewerken`)}
                className="rounded-lg bg-card p-3 text-left"
              >
                <span className="block font-semibold">{t.title}</span>
                <span className="block text-xs text-muted">
                  {t.time?.slice(0, 5)} · {t.groupName ?? 'Individueel'} · {t.athleteCount} atleten
                </span>
              </button>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={() => navigate('/afrondingen')}
          className="mt-6 block text-sm font-semibold text-accent"
        >
          Alle afrondingen en presentie
        </button>
      </div>
      )}

      {/* Laptop/web (8.6, node 201:1883): dezelfde data als hierboven, maar als 4
          statistiek-tegels + een 3-koloms werkvlak i.p.v. 1 doorlopende lijst. */}
      {isDesktop && (
      <div className="flex h-screen flex-col px-7 py-6 text-ink">
        <div className="flex items-center gap-2.5">
          <div className="flex-1">
            <p className="text-sm text-muted-2">{todayLabel}</p>
            <h1 className="font-heading text-[28px] font-bold">Overzicht</h1>
          </div>
          <Button variant="outline" onClick={() => navigate('/upload')}>
            Uploaden
          </Button>
          <Button variant="primary" onClick={() => navigate('/planning/sjabloon-kiezen', { state: { date: toDateKey(new Date()) } })}>
            + Training
          </Button>
        </div>

        {data && (
          <div className="mt-4 flex gap-3 whitespace-nowrap font-bold">
            <div className="flex-1 rounded-[14px] border border-line bg-card px-4 py-3.5">
              <p className="text-xs text-muted">Ingevuld vandaag</p>
              <p className="font-heading text-2xl">
                {data.stats.filledTodayDone} van {data.stats.filledTodayTotal}
              </p>
            </div>
            <div className="flex-1 rounded-[14px] border border-line bg-card px-4 py-3.5">
              <p className="text-xs text-muted">Klachten</p>
              <p className="font-heading text-2xl">{data.stats.complaintsToday}</p>
            </div>
            <div className="flex-1 rounded-[14px] border border-line bg-card px-4 py-3.5">
              <p className="text-xs text-muted">Presentie {new Date().toLocaleDateString('nl-NL', { month: 'long' })}</p>
              <p className="font-heading text-2xl">{data.stats.presencePercentage ?? '—'}%</p>
            </div>
            <div className="flex-1 rounded-[14px] border border-line bg-card px-4 py-3.5">
              <p className="text-xs text-muted">Ongelezen berichten</p>
              <p className="font-heading text-2xl">{data.stats.unreadMessages}</p>
            </div>
          </div>
        )}

        <div className="mt-4 flex min-h-0 flex-1 gap-4">
          <div className="flex min-w-0 flex-1 flex-col rounded-2xl border border-line bg-card px-[18px] py-4">
            <p className="font-heading text-base font-bold">Actie nodig</p>
            {data?.actionNeeded.complaints.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/klacht/${c.id}`)}
                className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0"
              >
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{c.athleteName}</span>
                  <span className="block text-xs text-muted">
                    Klacht · {c.bodyLocation} {c.side !== 'n.v.t.' ? c.side : ''} {c.painLevel}/10
                  </span>
                </span>
                <Tag label="Klacht" variant="accent" />
              </button>
            ))}
            {data && data.actionNeeded.pendingLinkRequests.count > 0 && (
              <button
                type="button"
                onClick={() => navigate('/koppelverzoeken')}
                className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0"
              >
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{data.actionNeeded.pendingLinkRequests.count} koppelverzoeken</span>
                  <span className="block text-xs text-muted">{data.actionNeeded.pendingLinkRequests.names.join(', ')}</span>
                </span>
              </button>
            )}
            {data && data.actionNeeded.notFilledCount > 0 && (
              <button
                type="button"
                onClick={() => navigate('/afrondingen')}
                className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0"
              >
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{data.actionNeeded.notFilledCount} trainingen niet ingevuld</span>
                  <span className="block text-xs text-muted">Herinnering gaat om 21:00 automatisch</span>
                </span>
              </button>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col rounded-2xl border border-line bg-card px-[18px] py-4">
            <p className="font-heading text-base font-bold">Vandaag gepland</p>
            {data?.todayTrainings.length === 0 && <p className="mt-2 text-sm text-muted">Niets gepland vandaag.</p>}
            {data?.todayTrainings.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => navigate(`/training/${t.id}/bewerken`)}
                className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0"
              >
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{t.title}</span>
                  <span className="block text-xs text-muted">
                    {t.time?.slice(0, 5)} · {t.groupName ?? 'Individueel'} · {t.athleteCount} atleten
                  </span>
                </span>
                <Tag label="Gepubliceerd" variant="success" />
              </button>
            ))}
          </div>

          <div className="flex min-w-0 flex-1 flex-col rounded-2xl border border-line bg-card px-[18px] py-4">
            <p className="font-heading text-base font-bold">Recent gedaan</p>
            {recent.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/afronding/${c.id}`)}
                className="flex items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0"
              >
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{c.athleteName}</span>
                  <span className="block text-xs text-muted">
                    {c.trainingTitle}
                    {c.perceivedEffort !== null ? ` · zwaarte ${c.perceivedEffort}` : ''}
                  </span>
                </span>
                <Tag
                  label={c.hasComplaint ? 'Klacht' : STATUS_LABEL[c.status]}
                  variant={c.hasComplaint ? 'accent' : c.status === 'gedaan' || c.status === 'deels' ? 'success' : 'accent'}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
      )}
    </CoachLayout>
  )
}
