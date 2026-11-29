import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Chip } from '../../components/Chip'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

const REASONS = ['Baan dicht', 'Onweer', 'Coach ziek', 'Anders']

// Figma 2.16 "Afgelasten of verplaatsen" (node 10:1326) — bottom sheet.
export function CancelOrMoveDialog({
  trainingId,
  title,
  subtitle,
  onClose,
  onDone,
}: {
  trainingId: number
  title: string
  subtitle: string
  onClose: () => void
  onDone: () => void
}) {
  const [tab, setTab] = useState<'afgelasten' | 'verplaatsen'>('afgelasten')
  const [reason, setReason] = useState('Onweer')
  const [message, setMessage] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [saving, setSaving] = useState(false)

  async function confirm() {
    setSaving(true)
    try {
      if (tab === 'afgelasten') {
        await apiFetch(`/trainings/${trainingId}/cancel`, { method: 'POST', body: JSON.stringify({ reason, message }) })
      } else {
        await apiFetch(`/trainings/${trainingId}/move`, { method: 'POST', body: JSON.stringify({ date, time }) })
      }
      onDone()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog onClose={onClose}>
      <h2 className="font-heading text-xl font-bold text-ink">{title}</h2>
      <p className="text-sm text-muted">{subtitle}</p>

      <div className="mt-4 flex overflow-hidden rounded-lg border border-line">
        <button
          type="button"
          onClick={() => setTab('afgelasten')}
          className={`flex-1 py-2 text-sm font-semibold ${tab === 'afgelasten' ? 'bg-ink text-white' : 'bg-white'}`}
        >
          Afgelasten
        </button>
        <button
          type="button"
          onClick={() => setTab('verplaatsen')}
          className={`flex-1 py-2 text-sm font-semibold ${tab === 'verplaatsen' ? 'bg-ink text-white' : 'bg-white'}`}
        >
          Verplaatsen
        </button>
      </div>

      {tab === 'afgelasten' ? (
        <>
          <p className="mt-4 mb-2 text-xs font-semibold text-muted">REDEN</p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <Chip key={r} label={r} selected={reason === r} onClick={() => setReason(r)} />
            ))}
          </div>
          <div className="mt-4">
            <InputField label={`Bericht`} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <Button variant="primary" className="mt-4 w-full" disabled={saving} onClick={confirm}>
            Afgelasten en melden
          </Button>
        </>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <InputField label="Nieuwe datum" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <InputField label="Nieuwe tijd" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <Button variant="primary" className="mt-4 w-full" disabled={saving || !date} onClick={confirm}>
            Verplaatsen
          </Button>
        </>
      )}
    </Dialog>
  )
}
