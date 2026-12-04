import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { SchemaRow } from '../../components/SchemaRow'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { openChatWith } from '../../lib/chat'
import { AthleteLayout } from './AthleteLayout'
import { TrainingReviewDesktop } from './TrainingReviewDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface ReviewResult {
  exerciseName: string
  seriesLabel: string | null
  volume: string | null
  intensity: string | null
  rest: string | null
  resultValue: string | null
  blockTitle: string | null
}
interface Review {
  id: number
  status: string
  perceivedEffort: number | null
  note: string | null
  trainingTitle: string
  trainingDate: string
  trainingTime: string | null
  location: string | null
  coachId: number
  results: ReviewResult[]
  complaint: { bodyLocation: string; side: string; painLevel: number } | null
  coachReply: { coachName: string; body: string; messageCount: number } | null
}

const STATUS_LABEL: Record<string, string> = { gedaan: 'Gedaan', deels: 'Deels', gestopt: 'Gestopt', niet_gedaan: 'Niet gedaan', afgemeld: 'Afgemeld' }
const EFFORT_WORD: Record<number, string> = { 1: 'heel licht', 2: 'licht', 3: 'licht', 4: 'gemiddeld', 5: 'gemiddeld', 6: 'pittig', 7: 'pittig', 8: 'zwaar', 9: 'zwaar', 10: 'maximaal' }

// Figma 4.8 "Training terugkijken" (node 144:1104).
export function TrainingReview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [review, setReview] = useState<Review | null>(null)

  useEffect(() => {
    apiFetch<Review>(`/athlete/trainings/${id}/review`).then(setReview)
  }, [id])

  if (!review) return null

  if (isDesktop) {
    return (
      <AthleteLayout>
        <TrainingReviewDesktop review={review} navigate={navigate} />
      </AthleteLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar
        title={review.trainingTitle}
        subtitle={`${new Date(review.trainingDate).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })} · ${review.trainingTime?.slice(0, 5) ?? ''} · ${review.location ?? ''}`}
        onBack={() => navigate(-1)}
      />

      <div className="mt-4 rounded-lg bg-card p-4">
        <div className="flex items-center justify-between">
          <span className="font-bold">Jouw afronding</span>
          <Tag label={STATUS_LABEL[review.status] ?? review.status} variant={review.status === 'gedaan' ? 'success' : 'accent'} />
        </div>
        <div className="mt-3 flex gap-2 text-xs">
          {review.perceivedEffort !== null && (
            <span className="rounded bg-bg px-2 py-1">
              Zwaarte / {review.perceivedEffort} · {EFFORT_WORD[review.perceivedEffort]}
            </span>
          )}
        </div>
        {review.note && <p className="mt-3 text-sm italic">&ldquo;{review.note}&rdquo;</p>}
      </div>

      {review.results.length > 0 && (
        <div className="mt-4 rounded-lg bg-card p-3">
          <p className="mb-2 text-xs font-semibold text-muted">SCHEMA EN JOUW TIJDEN</p>
          <SchemaRow role="kop" oefening="Oefening" volume="Volume" doel="Doel" rust="Resultaat" />
          {review.results.map((r, i) => (
            <SchemaRow
              key={i}
              role="resultaat"
              oefening={`${r.exerciseName}${r.seriesLabel ? ` · ${r.seriesLabel}` : ''}`}
              volume={r.volume ?? undefined}
              doel={r.intensity ?? undefined}
              resultaat={r.resultValue ?? '—'}
            />
          ))}
        </div>
      )}

      {review.complaint && (
        <div className="mt-4 rounded-lg bg-card p-3">
          <p className="text-xs font-semibold text-muted">KLACHT</p>
          <p className="font-bold">
            {review.complaint.bodyLocation} {review.complaint.side !== 'n.v.t.' ? `(${review.complaint.side})` : ''} · {review.complaint.painLevel}/10
          </p>
        </div>
      )}

      {review.coachReply && (
        <button
          type="button"
          onClick={() => openChatWith(review.coachId, navigate)}
          className="mt-4 block w-full rounded-lg bg-card p-3 text-left"
        >
          <span className="flex items-center justify-between font-semibold text-accent-text">
            <span>
              {review.coachReply.coachName} · {review.coachReply.messageCount} berichten
            </span>
            <span aria-hidden="true">›</span>
          </span>
          <p className="mt-1 text-sm text-muted">{review.coachReply.body}</p>
        </button>
      )}

      <Button variant="dark" className="mt-6 w-full" onClick={() => openChatWith(review.coachId, navigate)}>
        Bespreek deze training
      </Button>

      <button type="button" onClick={() => navigate(`/afronding/${id}/wijzigen`)} className="mt-4 block w-full text-center text-sm font-semibold text-accent-text">
        Afronding wijzigen
      </button>
    </div>
  )
}
