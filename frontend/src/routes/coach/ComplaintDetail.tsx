import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { ComplaintDetailDesktop } from './ComplaintDetailDesktop'
import { CoachLayout } from './CoachLayout'

interface Detail {
  id: number
  athleteId: number
  athleteName: string
  context: string
  bodyLocation: string
  side: string
  painLevel: number
  kind: string | null
  createdAt: string
  acknowledgedAt: string
  trainingTitle: string | null
  trainingDate: string | null
  upcomingTrainings: Array<{ id: number; title: string; date: string; status: string }>
  history: Array<{ id: number; bodyLocation: string; side: string; painLevel: number; createdAt: string; acknowledgedAt: string | null }>
}

const KIND_LABEL: Record<string, string> = {
  plotseling: 'Plotseling',
  stijfheid: 'Stijfheid',
  kramp: 'Kramp',
  zeurend: 'Zeurend',
  oude_blessure: 'Oude blessure',
  weet_niet: 'Weet ik niet',
}

// Figma 3.3 "Klachtmelding" (node 12:570).
export function ComplaintDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [data, setData] = useState<Detail | null>(null)

  useEffect(() => {
    apiFetch<Detail>(`/complaints/${id}`).then(setData)
  }, [id])

  if (!data) return null

  if (isDesktop) {
    return (
      <CoachLayout>
        <ComplaintDetailDesktop data={data} navigate={navigate} />
      </CoachLayout>
    )
  }

  const rows: Array<[string, string]> = [
    ['Lichaamsdeel', `${data.bodyLocation}${data.side !== 'n.v.t.' ? ' · ' + data.side : ''}`],
    ['Pijn', `${data.painLevel} / 10`],
    ['Soort', data.kind ? KIND_LABEL[data.kind] ?? data.kind : '—'],
  ]

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Klacht na training" subtitle={`${data.athleteName} · ${new Date(data.createdAt).toLocaleString('nl-NL')}`} onBack={() => navigate(-1)} />

      <div className="mt-4 divide-y divide-divider rounded-lg bg-card p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between py-2 text-sm">
            <span className="text-muted">{label}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>

      {data.upcomingTrainings.length > 0 && (
        <section className="mt-4">
          <p className="text-xs font-semibold text-muted">GEVOLGEN VOOR PLANNING</p>
          <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
            {data.upcomingTrainings.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => navigate(`/training/${t.id}/bewerken`)}
                className="flex w-full items-center justify-between p-3 text-left"
              >
                <span className="text-sm">{t.date} · {t.title}</span>
                <Tag label="Aanpassen?" variant="accent" />
              </button>
            ))}
          </div>
        </section>
      )}

      <p className="mt-4 text-xs text-muted">
        Alleen jij en {data.athleteName.split(' ')[0]} zien deze melding (gezondheidsgegevens).
      </p>

      <div className="mt-6 flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          onClick={async () => {
            const chat = await apiFetch<{ chatId: number }>(`/chats/with/${data.athleteId}`)
            navigate(`/chat/${chat.chatId}`)
          }}
        >
          Reageren
        </Button>
        <Button variant="primary" className="flex-1" onClick={() => navigate('/planning')}>
          Trainingen aanpassen
        </Button>
      </div>
    </div>
  )
}
