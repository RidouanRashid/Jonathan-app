import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { SchemaRow } from '../../components/SchemaRow'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface Detail {
  id: number
  status: string
  perceivedEffort: number | null
  note: string | null
  athleteId: number
  athleteName: string
  trainingTitle: string
  trainingDate: string
  results: Array<{ blockTitle: string; exerciseName: string; volume: string | null; intensity: string | null; rest: string | null; resultValue: string | null }>
}

// Figma 3.2 "Afgeronde training" (node 12:441).
export function CompletionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState<Detail | null>(null)

  useEffect(() => {
    apiFetch<Detail>(`/completions/${id}`).then(setData)
  }, [id])

  if (!data) return null

  const blocks = Array.from(new Set(data.results.map((r) => r.blockTitle)))

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title={data.athleteName} subtitle={`${data.trainingDate} · ${data.trainingTitle}`} onBack={() => navigate(-1)} />

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-card p-3">
          <p className="text-xs text-muted">Status</p>
          <p className="font-semibold">{data.status}</p>
        </div>
        <div className="rounded-lg bg-card p-3">
          <p className="text-xs text-muted">Zwaarte</p>
          <p className="font-semibold">{data.perceivedEffort ?? '–'} / 10</p>
        </div>
        <div className="rounded-lg bg-card p-3">
          <p className="text-xs text-muted">Resultaten</p>
          <p className="font-semibold">{data.results.length}</p>
        </div>
      </div>

      {blocks.map((block) => (
        <div key={block} className="mt-4 rounded-lg bg-card p-3">
          <p className="mb-1 font-heading font-bold">{block}</p>
          <SchemaRow role="kop" oefening="Oefening" volume="Volume" doel="Doel" rust="Gedaan" />
          {data.results
            .filter((r) => r.blockTitle === block)
            .map((r, i) => (
              <SchemaRow
                key={i}
                role="resultaat"
                oefening={r.exerciseName}
                volume={r.volume ?? ''}
                doel={r.intensity ?? ''}
                resultaat={r.resultValue ?? '–'}
              />
            ))}
        </div>
      ))}

      {data.note && (
        <div className="mt-4 rounded-lg bg-card p-3">
          <p className="text-xs font-semibold text-muted">OPMERKING ATLEET</p>
          <p className="mt-1 text-sm">{data.note}</p>
        </div>
      )}

      <div className="mt-6 flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => navigate(`/training/${data.id}/aanpassen/${data.athleteId}`)}>
          Aanpassen
        </Button>
        <Button
          variant="primary"
          className="flex-1"
          onClick={async () => {
            const chat = await apiFetch<{ chatId: number }>(`/chats/with/${data.athleteId}`)
            navigate(`/chat/${chat.chatId}`)
          }}
        >
          Reageer in chat
        </Button>
      </div>
    </div>
  )
}
