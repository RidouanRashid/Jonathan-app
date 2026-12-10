import { useNavigate, useLocation } from 'react-router-dom'
import { Button } from '../../components/Button'
import { getPendingCompletions } from '../../lib/offlineQueue'

interface NavState {
  trainingTitle: string
  statusLabel: string
  perceivedEffort: number | null
  coachName: string | null
}
interface QueueRow {
  trainingTitle: string
  statusLabel: string
  perceivedEffort: number | null
}

// Figma 5.17 "Opgeslagen op je telefoon" (node `187:1566`): de afronding kon niet meteen
// verstuurd worden, dus ligt lokaal klaar tot de browser weer online is (zie
// lib/offlineQueue.ts). Twee manieren om hier te komen: direct na het offline afronden zelf
// (navigatie-state vanuit Afronden.tsx, precies 1 item — Figma's eigen mockup) of via het
// "N opgeslagen"-linkje op /vandaag (Vandaag.tsx) zonder state, dan toont dit scherm de
// VOLLEDIGE lokale wachtrij i.p.v. alleen het laatst-ingevoerde item.
export function OpgeslagenOffline() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const navState = state as NavState | null
  const queue = getPendingCompletions()

  if (!navState && queue.length === 0) {
    navigate('/vandaag', { replace: true })
    return null
  }

  const rows: QueueRow[] = navState
    ? [{ trainingTitle: navState.trainingTitle, statusLabel: navState.statusLabel, perceivedEffort: navState.perceivedEffort }]
    : queue.map((q) => ({ trainingTitle: q.trainingTitle, statusLabel: q.statusLabel, perceivedEffort: q.perceivedEffort }))
  const coachName = navState?.coachName ?? queue[0]?.coachName ?? 'je coach'

  return (
    <div className="flex min-h-screen flex-col justify-between bg-bg px-6 pb-10 pt-16 text-ink">
      <div>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-3xl">📵</div>
        <p className="mt-4 text-center font-heading text-xl font-bold">Opgeslagen op je telefoon</p>
        <p className="mt-2 text-center text-sm text-muted">
          Je hebt nu geen internet. Zodra je weer verbinding hebt, {rows.length > 1 ? 'gaan je afrondingen' : 'gaat je afronding'} automatisch naar {coachName}.
        </p>

        <div className="mt-6 flex flex-col gap-2">
          {rows.map((row, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg bg-card p-3">
              <span>
                <span className="block font-semibold">{row.trainingTitle}</span>
                <span className="block text-xs text-muted">
                  {row.statusLabel}
                  {row.perceivedEffort !== null && ` · zwaarte ${row.perceivedEffort}`}
                </span>
              </span>
              <span className="rounded-full bg-chip px-2 py-0.5 text-xs font-semibold">Wacht op internet</span>
            </div>
          ))}
        </div>
      </div>

      <Button variant="outline" className="w-full" onClick={() => navigate('/vandaag')}>
        Terug naar Vandaag
      </Button>
    </div>
  )
}
