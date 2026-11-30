import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'

interface NavState {
  exerciseName: string
  newValue: string
  previousValue: string | null
  coachName: string
}

function parseNumeric(value: string): number | null {
  const match = value.replace(',', '.').match(/-?\d+(\.\d+)?/)
  return match ? parseFloat(match[0]) : null
}

// Figma 5.15 "Nieuw PR" (node 187:1472) — komt na 5.14 als het resultaat beter is dan de
// vorige PR.
export function NieuwPr() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as NavState | null

  if (!state) {
    navigate('/vandaag', { replace: true })
    return null
  }

  const newNum = parseNumeric(state.newValue)
  const prevNum = state.previousValue ? parseNumeric(state.previousValue) : null
  const delta = newNum !== null && prevNum !== null ? Math.abs(prevNum - newNum).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <span className="flex h-18 w-18 items-center justify-center rounded-full bg-accent-soft text-4xl" aria-hidden="true">🏆</span>
      <p className="mt-4 font-heading text-[22px] font-bold">Nieuw PR!</p>
      <p className="mt-1 text-sm text-muted">{state.exerciseName}</p>

      <div className="mt-6 w-full rounded-lg bg-card p-6">
        <p className="font-heading text-[44px] font-bold text-accent-text">{state.newValue}</p>
        {delta && state.previousValue && (
          <p className="mt-1 text-sm text-muted">
            {delta} sneller dan je vorige PR ({state.previousValue})
          </p>
        )}
      </div>

      <p className="mt-6 rounded-lg border border-line bg-white p-3 text-sm text-muted">
        Je PR&apos;s zijn bijgewerkt. Percentages in je schema rekenen vanaf nu met {state.newValue}.{' '}
        {state.coachName.split(' ')[0]} ziet je nieuwe PR ook.
      </p>

      <div className="mt-8 flex w-full gap-2">
        <Button variant="outline" className="flex-1" onClick={() => navigator.share?.({ text: `Nieuw PR! ${state.exerciseName}: ${state.newValue}` })}>
          Delen
        </Button>
        <Button variant="primary" className="flex-1" onClick={() => navigate('/vandaag')}>
          Klaar
        </Button>
      </div>
    </div>
  )
}
