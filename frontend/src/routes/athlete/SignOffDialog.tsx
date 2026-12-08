import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Dialog } from '../../components/Dialog'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

type Reason = 'ziek' | 'kan_niet' | 'later'
const REASONS: Array<{ reason: Reason; label: string; subtext: string }> = [
  { reason: 'ziek', label: 'Ziek', subtext: 'Afmelden, verder niets invullen' },
  { reason: 'kan_niet', label: 'Kan niet', subtext: 'Andere afspraak, school of werk' },
  { reason: 'later', label: 'Ik kom later', subtext: '+15, +30 of +60 minuten' },
]

// 9.10 "Afmelden" (node 204:2477): Figma toont dit als modaal venster over 9.6 heen
// ("Afmelden ⟶ 9.6" bevestigt: sluit en blijf op 9.6), hier als dialoog i.p.v. een eigen
// pagina — net als 9.8. Figma's 4 reden-chips (Ziek/Blessure/School of werk/Anders) zijn
// niet 1-op-1 gebouwd: `POST /trainings/:id/signout` accepteert alleen ziek/kan_niet/later
// (zelfde 3 als mobiel, zie SignOff.tsx) — "Blessure" en "Anders" bestaan niet als
// backend-reden. "Klacht of blessure" blijft daarom, net als op mobiel, een link naar de
// aparte /klacht/vooraf-flow i.p.v. iets hier opnieuw te bouwen.
export function SignOffDialog({
  trainingId,
  onClose,
  onSignedOff,
  navigate,
}: {
  trainingId: number
  onClose: () => void
  onSignedOff: () => void
  navigate: ReturnType<typeof useNavigate>
}) {
  const [laterMinutes, setLaterMinutes] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  async function signoff(reason: Reason, lateMinutes?: number) {
    setSaving(true)
    try {
      await apiFetch(`/trainings/${trainingId}/signout`, { method: 'POST', body: JSON.stringify({ reason, late_minutes: lateMinutes }) })
      onSignedOff()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog onClose={onClose}>
      <h2 className="font-heading text-xl font-bold text-ink">Afmelden voor vandaag?</h2>
      <p className="mt-1 text-sm text-muted-2">Eén tik is genoeg. Je coach krijgt direct bericht.</p>

      <div className="mt-4 flex flex-col gap-2">
        {REASONS.map(({ reason, label, subtext }) => (
          <div key={reason} className="rounded-xl border border-line p-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => (reason === 'later' ? setLaterMinutes((m) => (m === null ? 30 : null)) : signoff(reason))}
              className="block w-full text-left"
            >
              <span className="block font-semibold">{label}</span>
              <span className="block text-xs text-muted">{subtext}</span>
            </button>
            {reason === 'later' && laterMinutes !== null && (
              <div className="mt-3">
                <div className="flex gap-2">
                  {[15, 30, 60].map((m) => (
                    <Chip key={m} label={`+${m}`} selected={laterMinutes === m} onClick={() => setLaterMinutes(m)} />
                  ))}
                </div>
                <Button variant="primary" className="mt-3 w-full" disabled={saving} onClick={() => signoff('later', laterMinutes)}>
                  Bevestigen
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          onClose()
          navigate('/klacht/vooraf', { state: { trainingId } })
        }}
        className="mt-3 flex min-h-9 w-full items-center gap-1.5 rounded-xl bg-accent-soft p-3 text-left"
      >
        <span className="flex-1">
          <span className="block text-sm font-bold text-accent-text">Klacht of blessure</span>
          <span className="block text-xs text-accent-text">Tik aan waar; je coach past je training aan</span>
        </span>
      </button>

      <Button variant="outline" className="mt-4 w-full" onClick={onClose}>
        Toch gewoon trainen
      </Button>
    </Dialog>
  )
}
