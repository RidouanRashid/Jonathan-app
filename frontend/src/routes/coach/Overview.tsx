import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'
import { toDateKey } from '../../lib/isoWeek'
import { CoachLayout } from './CoachLayout'

interface Overview {
  coachName: string
  actionNeeded: {
    complaints: Array<{ id: number; athleteName: string; bodyLocation: string; side: string; painLevel: number }>
    pendingLinkRequests: { count: number; names: string[] }
    notFilledCount: number
  }
  todayTrainings: Array<{ id: number; title: string; time: string | null; groupName: string | null; athleteCount: number }>
}

const DISMISS_KEY = 'coach-atleet:eerste-keer-weggeklikt'

// Figma 2.1 "Overzicht (coach)" (node 10:124) / 2.15 "Eerste keer, lege staat" (node
// 185:1259). Trigger: 0 groepen én niet eerder weggeklikt ("Ik kijk eerst rond",
// client-only onthouden — er is geen backend-veld voor nodig, zodra de coach een groep
// maakt verdwijnt dit scherm toch vanzelf).
export function Overview() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState<Overview | null>(null)
  const [groupCount, setGroupCount] = useState<number | null>(null)
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === '1')

  useEffect(() => {
    apiFetch<Overview>('/coach/overview').then(setData)
    apiFetch<{ groups: unknown[] }>('/groups').then((res) => setGroupCount(res.groups.length))
  }, [])

  const todayLabel = new Date().toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'long' })

  if (groupCount === 0 && !dismissed) {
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
    </CoachLayout>
  )
}
