import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface Coach {
  id: number
  name: string
  disciplines: string[]
  since: string
}

// 5.25/9.26 "Coach loskoppelen": vanuit Profiel (5.13/9.21) per coach, gedeeld
// bevestigingsvenster (mobiele bottom sheet / desktop gecentreerde kaart via Dialog.tsx) —
// desktop toont in Figma een losse kop "X loskoppelen?" i.p.v. de avatar-rij; niet apart
// nagebouwd, zelfde schermtekst/knoppen volstaan voor beide.
export function CoachUnlinkDialog({ coach, onClose, onUnlinked }: { coach: Coach; onClose: () => void; onUnlinked: () => void }) {
  const [saving, setSaving] = useState(false)

  async function unlink() {
    setSaving(true)
    try {
      await apiFetch(`/links/coach/${coach.id}`, { method: 'DELETE' })
      onUnlinked()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog onClose={onClose}>
      <div className="flex items-center gap-3">
        <Avatar name={coach.name} size={36} />
        <span className="flex-1">
          <span className="block text-[17px] font-bold text-ink">{coach.name}</span>
          <span className="block text-xs text-muted">
            {coach.disciplines.join(' + ')} · gekoppeld sinds{' '}
            {new Date(coach.since).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}
          </span>
        </span>
      </div>
      <p className="mt-4 text-sm text-muted-2">
        Na loskoppelen ziet {coach.name.split(' ')[0]} niets meer van je: geen trainingen, afrondingen of
        klachten. Jullie chat wordt gesloten. Je eigen gegevens blijven van jou.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <Button variant="primary" className="!bg-danger" disabled={saving} onClick={unlink}>
          Loskoppelen
        </Button>
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Annuleren
        </Button>
      </div>
    </Dialog>
  )
}
