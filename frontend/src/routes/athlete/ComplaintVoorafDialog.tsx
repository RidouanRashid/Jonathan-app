import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { BodyMap, type BodyPoint } from '../../components/BodyMap'
import { apiFetch } from '../../lib/api'

const CAPABILITY_OPTIONS: Array<{ value: 'alleen_kracht' | 'alleen_loopwerk' | 'niets'; label: string }> = [
  { value: 'alleen_kracht', label: 'Alleen kracht' },
  { value: 'alleen_loopwerk', label: 'Alleen loopwerk' },
  { value: 'niets', label: 'Niets' },
]
const KIND_OPTIONS = [
  { value: 'plotseling', label: 'Plotseling' },
  { value: 'stijfheid', label: 'Stijfheid' },
  { value: 'kramp', label: 'Kramp' },
  { value: 'zeurend', label: 'Zeurend' },
  { value: 'oude_blessure', label: 'Oude blessure' },
  { value: 'weet_niet', label: 'Weet ik niet' },
]

// 9.11 "Klacht vooraf" (node 206:3074): Figma legt dit als modaal venster over 9.6 heen
// ("Versturen ⟶ 9.6" bevestigt: sluit en blijf op 9.6), hier als dialoog i.p.v. een eigen
// pagina op /klacht/vooraf — net als 9.8/9.10. Figma's "Plotseling/Geleidelijk"-schakelaar
// is hier het volledige 6-optie `kind`-veld (dezelfde set als overal elders in de app):
// `POST /api/complaints` ondersteunt dit veld al voor elke context, mobiel's
// ComplaintVooraf.tsx stuurde het alleen nooit mee — een veilige, bestaande-endpoint-
// uitbreiding. Figma's "Train je vandaag mee?" (Ja/Liever aangepast/Nee, ik meld me af) is
// niet gebouwd: dat is een andere indeling dan het echte `capability`-veld
// (alleen_kracht/alleen_loopwerk/niets), en "Nee, ik meld me af" zou een aparte
// afmeld-mutatie moeten combineren die deze endpoint niet doet — de 3 echte mobiele opties
// blijven hier gehandhaafd. De "Na versturen zie je of Mark het heeft gezien... anders ook
// naar Esther"-infotekst is niet gebouwd: er bestaat geen escalatie naar een 2e coach,
// alleen een losse `acknowledged_at` (8.19) die hier nergens aan de atleet getoond wordt.
export function ComplaintVoorafDialog({
  trainingId,
  trainingTime,
  onClose,
}: {
  trainingId: number | undefined
  trainingTime: string | null
  onClose: () => void
}) {
  const [point, setPoint] = useState<BodyPoint | null>(null)
  const [painLevel, setPainLevel] = useState<number | null>(null)
  const [kind, setKind] = useState<string | null>(null)
  const [capability, setCapability] = useState<(typeof CAPABILITY_OPTIONS)[number]['value'] | null>('alleen_kracht')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (!point || painLevel === null) return
    setSaving(true)
    try {
      await apiFetch('/complaints', {
        method: 'POST',
        body: JSON.stringify({
          context: 'vooraf',
          training_id: trainingId,
          body_location: point.bodyLocation,
          side: point.side,
          pain_level: painLevel,
          kind,
          capability,
        }),
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog onClose={onClose} desktopWidthClassName="w-[640px]">
      <h2 className="font-heading text-xl font-bold text-ink">Klacht melden</h2>
      <p className="mt-1 text-sm text-muted-2">{trainingTime ? `Je coach ziet het vóór de training van ${trainingTime.slice(0, 5)}.` : 'Je coach ziet dit vóór de training.'}</p>

      <div className="mt-4 flex gap-5">
        <BodyMap onPick={setPoint} />
        <div className="flex-1">
          {point ? (
            <p className="text-sm font-semibold">
              {point.bodyLocation} {point.side !== 'n.v.t.' ? `(${point.side})` : ''}
            </p>
          ) : (
            <p className="text-sm text-muted">Tik op het lichaam waar je het voelt.</p>
          )}

          <div className="mt-3 flex items-center justify-between">
            <p className="text-sm font-semibold">Hoeveel pijn?</p>
            <span className="text-sm font-bold text-accent-text">{painLevel ?? '–'}/10</span>
          </div>
          <div className="mt-1.5 flex gap-1">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPainLevel(n)}
                className={`h-[34px] flex-1 rounded-lg text-xs font-bold ${painLevel !== null && n <= painLevel ? 'bg-accent text-white' : 'bg-accent-soft text-accent-text'}`}
              >
                {n}
              </button>
            ))}
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-muted">Soort (mag je overslaan)</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {KIND_OPTIONS.map((opt) => (
              <Chip key={opt.value} label={opt.label} selected={kind === opt.value} onClick={() => setKind(kind === opt.value ? null : opt.value)} />
            ))}
          </div>

          <p className="mt-4 text-sm font-semibold">Wat kun je wel?</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {CAPABILITY_OPTIONS.map((opt) => (
              <Chip key={opt.value} label={opt.label} selected={capability === opt.value} onClick={() => setCapability(opt.value)} />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex gap-2.5">
        <Button variant="outline" className="flex-1" onClick={onClose}>
          Annuleren
        </Button>
        <Button variant="primary" className="flex-1" disabled={saving || !point || painLevel === null} onClick={submit}>
          Versturen
        </Button>
      </div>
    </Dialog>
  )
}
