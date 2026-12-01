import { useNavigate, useLocation } from 'react-router-dom'
import { Button } from '../../components/Button'

interface NavState {
  trainingTitle: string
  statusLabel: string
  perceivedEffort: number | null
  coachName: string | null
}

// Figma 5.17 "Opgeslagen op je telefoon" (node, "zonder internet"-variant): de afronding kon
// niet meteen verstuurd worden, dus ligt lokaal klaar tot de browser weer online is (zie
// lib/offlineQueue.ts). Alleen bereikbaar via de navigatie-state vanuit Afronden.tsx.
export function OpgeslagenOffline() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const data = state as NavState | null

  if (!data) {
    navigate('/vandaag', { replace: true })
    return null
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-bg px-6 pb-10 pt-16 text-ink">
      <div>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-3xl">📵</div>
        <p className="mt-4 text-center font-heading text-xl font-bold">Opgeslagen op je telefoon</p>
        <p className="mt-2 text-center text-sm text-muted">
          Je hebt nu geen internet. Zodra je weer verbinding hebt, gaat je afronding automatisch naar {data.coachName ?? 'je coach'}.
        </p>

        <div className="mt-6 flex items-center justify-between rounded-lg bg-card p-3">
          <span>
            <span className="block font-semibold">{data.trainingTitle}</span>
            <span className="block text-xs text-muted">
              {data.statusLabel}
              {data.perceivedEffort !== null && ` · zwaarte ${data.perceivedEffort}`}
            </span>
          </span>
          <span className="rounded-full bg-chip px-2 py-0.5 text-xs font-semibold">Wacht op internet</span>
        </div>
      </div>

      <Button variant="outline" className="w-full" onClick={() => navigate('/vandaag')}>
        Terug naar Vandaag
      </Button>
    </div>
  )
}
