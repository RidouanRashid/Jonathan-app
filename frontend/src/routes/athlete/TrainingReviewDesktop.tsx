import type { useNavigate } from 'react-router-dom'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { openChatWith } from '../../lib/chat'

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

// 9.15 "Training terugkijken" (node 204:2908): laptop/web legt het schema (gegroepeerd per
// blok, "blockTitle" is een nieuw leesveld op AthleteTodayController::completion()) links
// neer en "Jouw afronding" rechts, i.p.v. 1 scrollende lijst.
export function TrainingReviewDesktop({ review, navigate }: { review: Review; navigate: ReturnType<typeof useNavigate> }) {
  const blocks = new Map<string, ReviewResult[]>()
  for (const r of review.results) {
    const key = r.blockTitle ?? ''
    blocks.set(key, [...(blocks.get(key) ?? []), r])
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">
            {new Date(review.trainingDate).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}
            {review.trainingTime ? ` · ${review.trainingTime.slice(0, 5)}` : ''}
            {review.location ? ` · ${review.location}` : ''}
          </p>
          <h1 className="font-heading text-[28px] font-bold">{review.trainingTitle}</h1>
        </div>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Terug
        </Button>
        <Button variant="outline" onClick={() => openChatWith(review.coachId, navigate)}>
          Chat over deze training
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Schema en resultaat</p>
          {Array.from(blocks.entries()).map(([title, rows]) => (
            <div key={title} className="flex flex-col gap-1.5">
              {title && <p className="text-xs font-bold uppercase tracking-wide text-muted">{title}</p>}
              <div className="flex items-center gap-2 text-[11px] text-muted">
                <span className="flex-1">Oefening</span>
                <span className="w-14 text-right">Volume</span>
                <span className="w-[72px] text-right">Doel</span>
                <span className="w-16 text-right">Resultaat</span>
              </div>
              {rows.map((r, i) => (
                <div key={i} className="flex items-center gap-2 border-t border-divider py-[7px] text-[13px] first:border-t-0">
                  <span className="flex-1 font-semibold">
                    {r.exerciseName}
                    {r.seriesLabel ? ` · ${r.seriesLabel}` : ''}
                  </span>
                  <span className="w-14 text-right">{r.volume}</span>
                  <span className="w-[72px] text-right font-bold">{r.intensity}</span>
                  <span className="w-16 text-right font-bold text-success">{r.resultValue ?? '—'}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="flex w-[440px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Jouw afronding</p>
          <div className="flex items-center gap-2.5 border-t border-divider py-[11px] first:border-t-0 first:pt-0">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Status</span>
              {review.perceivedEffort !== null && <span className="block text-xs text-muted">Zwaarte {review.perceivedEffort}</span>}
            </span>
            <Tag label={STATUS_LABEL[review.status] ?? review.status} variant={review.status === 'gedaan' ? 'success' : 'accent'} />
          </div>
          {review.note && (
            <div className="border-t border-divider py-[11px]">
              <p className="text-sm font-semibold">Notitie</p>
              <p className="text-xs text-muted">&ldquo;{review.note}&rdquo;</p>
            </div>
          )}
          {review.complaint && (
            <div className="border-t border-divider py-[11px]">
              <p className="text-sm font-semibold">Klacht</p>
              <p className="text-xs text-muted">
                {review.complaint.bodyLocation} {review.complaint.side !== 'n.v.t.' ? `(${review.complaint.side})` : ''} · {review.complaint.painLevel}/10
              </p>
            </div>
          )}

          {review.coachReply && (
            <>
              <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted">Reactie van je coach</p>
              <button
                type="button"
                onClick={() => openChatWith(review.coachId, navigate)}
                className="mt-1.5 flex items-center gap-2.5 rounded-[14px] bg-bg px-3.5 py-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{review.coachReply.coachName}</span>
                  <span className="block text-xs text-muted">{review.coachReply.body}</span>
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => navigate(`/afronding/${review.id}/wijzigen`)}
            className="mt-4 rounded-[14px] border border-border py-3 text-center text-sm font-bold"
          >
            Afronding wijzigen
          </button>
        </div>
      </div>
    </div>
  )
}
