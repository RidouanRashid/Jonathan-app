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

// Figma 2.1 "Overzicht (coach)" (node 10:124).
export function Overview() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [data, setData] = useState<Overview | null>(null)

  useEffect(() => {
    apiFetch<Overview>('/coach/overview').then(setData)
  }, [])

  const todayLabel = new Date().toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'long' })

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
