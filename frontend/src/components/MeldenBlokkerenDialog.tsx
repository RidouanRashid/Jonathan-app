import { useState } from 'react'
import { Dialog } from './Dialog'
import { Button } from './Button'
import { apiFetch } from '../lib/api'

interface Props {
  chatId: number
  otherUserName: string
  clubName: string | null
  onClose: () => void
  onBlocked: () => void
}

// 5.27/9.28 "Melden of blokkeren" — bereikbaar via "⋯" in elke chat (mobiel + web, en ook
// voor de coach-kant van 3.6, zoals Figma's eigen annotatie aangeeft). Gedeeld tussen
// coach- en atleet-chatschermen, via de bestaande responsive Dialog.tsx. Figma's desktop-
// mockup toont onder de 3 rijen nog een los "Annuleren"/"Melden"-knoppenpaar (hergebruik van
// hetzelfde confirm-knoppenpaar als 9.26), maar de mobiele versie heeft alleen "Annuleren" —
// hier kiest elke rij-klik direct (zelfde "Desktop-vereenvoudiging" als 8.30/9.26), geen los
// 2e bevestigingsscherm.
export function MeldenBlokkerenDialog({ chatId, otherUserName, clubName, onClose, onBlocked }: Props) {
  const [reported, setReported] = useState(false)
  const [busy, setBusy] = useState(false)
  const firstName = otherUserName.split(' ')[0]

  async function report() {
    setBusy(true)
    try {
      await apiFetch(`/chats/${chatId}/report`, { method: 'POST' })
      setReported(true)
    } finally {
      setBusy(false)
    }
  }

  async function block() {
    setBusy(true)
    try {
      await apiFetch(`/chats/${chatId}/block`, { method: 'POST' })
      onBlocked()
      onClose()
    } finally {
      setBusy(false)
    }
  }

  if (reported) {
    return (
      <Dialog onClose={onClose}>
        <p className="text-[17px] font-bold text-ink">Melding verstuurd</p>
        <p className="mt-2 text-sm text-muted-2">
          Bedankt. {firstName} ziet niet dat jij dit gesprek hebt gemeld.
        </p>
        <Button variant="outline" className="mt-4 w-full" onClick={onClose}>
          Sluiten
        </Button>
      </Dialog>
    )
  }

  return (
    <Dialog onClose={onClose}>
      <p className="text-[20px] font-bold text-ink">{otherUserName}</p>
      <div className="mt-3 flex flex-col divide-y divide-divider overflow-hidden rounded-[14px] bg-card">
        <button type="button" disabled={busy} onClick={report} className="flex flex-col gap-0.5 p-3 text-left">
          <span className="text-sm font-semibold">Gesprek melden</span>
          <span className="text-xs text-muted">
            Gaat naar de vertrouwenspersoon van {clubName ?? 'je club'}; {firstName} ziet niet dat jij meldt
          </span>
        </button>
        <button type="button" disabled={busy} onClick={block} className="flex flex-col gap-0.5 p-3 text-left">
          <span className="text-sm font-semibold text-danger">Blokkeren</span>
          <span className="text-xs text-muted">
            {firstName} kan je geen berichten meer sturen. Je trainingen blijven gewoon doorgaan.
          </span>
        </button>
        <div className="flex flex-col gap-0.5 p-3">
          <span className="text-sm font-semibold">Vertrouwenspunt sport</span>
          <span className="text-xs text-muted">Centrum Veilige Sport · anoniem advies</span>
        </div>
      </div>
      <Button variant="outline" className="mt-4 w-full" onClick={onClose}>
        Annuleren
      </Button>
    </Dialog>
  )
}
