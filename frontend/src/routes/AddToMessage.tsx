import { useLocation, useNavigate } from 'react-router-dom'
import { Dialog } from '../components/Dialog'
import { Button } from '../components/Button'

// Figma 5.19 "Toevoegen aan bericht" (node 187:1652) — bottom sheet vanuit de
// chat-composer. Foto/video en camera zijn bewust niet gebouwd: dat vereist een nieuwe
// upload/opslag-voorziening voor chat-bijlagen die nergens anders in de app bestaat
// (messages heeft alleen een training_id-kolom, geen bestand-kolom) — zie docs/screens.md.
export function AddToMessage() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo ?? '/chat'

  return (
    <Dialog onClose={() => navigate(returnTo)}>
      <h2 className="font-heading text-lg font-bold text-ink">Toevoegen aan je bericht</h2>

      <div className="mt-4 divide-y divide-divider rounded-lg bg-white">
        <button
          type="button"
          onClick={() => navigate('/chat/training-koppelen', { state: { returnTo } })}
          className="flex w-full items-center gap-3 p-3 text-left"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft" aria-hidden="true">🏃</span>
          <span className="flex-1">
            <span className="block font-semibold">Training</span>
            <span className="block text-xs text-muted">Koppel een training aan je bericht</span>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <Button variant="outline" className="mt-4 w-full" onClick={() => navigate(returnTo)}>
        Annuleren
      </Button>
    </Dialog>
  )
}
