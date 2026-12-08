import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { BodyMap, type BodyPoint } from '../../components/BodyMap'
import { apiFetch } from '../../lib/api'

type Status = 'gedaan' | 'deels' | 'gestopt' | 'niet_gedaan'
const STATUS_OPTIONS: Array<{ value: Status; label: string }> = [
  { value: 'gedaan', label: 'Gedaan' },
  { value: 'deels', label: 'Deels' },
  { value: 'gestopt', label: 'Gestopt' },
  { value: 'niet_gedaan', label: 'Niet gedaan' },
]
const KIND_OPTIONS = [
  { value: 'plotseling', label: 'Plotseling' },
  { value: 'stijfheid', label: 'Stijfheid' },
  { value: 'kramp', label: 'Kramp' },
  { value: 'zeurend', label: 'Zeurend' },
  { value: 'oude_blessure', label: 'Oude blessure' },
  { value: 'weet_niet', label: 'Weet ik niet' },
]

interface SchemaRowData {
  schemaRowId: number
  seriesLabel: string | null
  volume: string | null
  intensity: string | null
}
interface ExerciseData {
  name: string
  rows: SchemaRowData[]
}
interface BlockData {
  title: string
  exercises: ExerciseData[]
}
interface ComplaintPoint extends BodyPoint {
  painLevel: number | null
}

// 9.8 "Afronden – uitgebreid" (node 204:2178): op mobiel een 4-staps-wizard
// (hoe_ging_het/klachten/resultaten/versturen, zie Afronden.tsx), hier als 1 gecombineerde
// dialoog over VandaagWeekDesktop.tsx heen — Figma toont dit letterlijk zo ("Opslaan ⟶
// 9.6": sluit de dialoog en keert terug naar het al-gebouwde 9.6-scherm, geen eigen
// "verzonden"-pagina nodig op desktop). Status/zwaarte blijven in het achtergrondpaneel
// (9.6 toont ze al); deze dialoog voegt alleen de uitgebreide velden toe: tijden per rij,
// opmerking en een optionele klacht. Figma's "Gestopt bij"-veld is niet gebouwd: er bestaat
// geen los backend-veld hiervoor (mobiel heeft 'm ook niet — "waar ben je gestopt" blijkt
// al impliciet uit welke tijd-velden leeg blijven), de vrije "Opmerking" dekt dit al.
export function AfrondenExtendedDialog({
  trainingId,
  status: initialStatus,
  effort,
  blocks,
  onClose,
  onSubmitted,
}: {
  trainingId: number
  status: Status
  effort: number | null
  blocks: BlockData[]
  onClose: () => void
  onSubmitted: (status: Status) => void
}) {
  const [status, setStatus] = useState<Status>(initialStatus)
  const [results, setResults] = useState<Record<number, string>>({})
  const [note, setNote] = useState('')
  const [points, setPoints] = useState<ComplaintPoint[]>([])
  const [kind, setKind] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    try {
      await apiFetch('/completions', {
        method: 'POST',
        body: JSON.stringify({
          training_id: trainingId,
          status,
          perceived_effort: effort,
          note: note || undefined,
          results: Object.entries(results)
            .filter(([, v]) => v !== '')
            .map(([schema_row_id, result_value]) => ({ schema_row_id: Number(schema_row_id), result_value })),
        }),
      })
      for (const p of points.filter((p) => p.painLevel !== null)) {
        await apiFetch('/complaints', {
          method: 'POST',
          body: JSON.stringify({
            context: 'na_afloop',
            training_id: trainingId,
            body_location: p.bodyLocation,
            side: p.side,
            pain_level: p.painLevel,
            kind,
          }),
        })
      }
      onSubmitted(status)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog onClose={onClose} desktopWidthClassName="w-[920px]">
      <h2 className="font-heading text-xl font-bold text-ink">Training afronden</h2>

      <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-muted">Hoe ging het?</p>
      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((opt) => (
          <Chip key={opt.value} label={opt.label} selected={status === opt.value} onClick={() => setStatus(opt.value)} />
        ))}
      </div>

      <div className="mt-4 flex gap-5">
        <div className="flex flex-1 flex-col gap-2.5">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Tijden (optioneel)</p>
          {blocks.map((block, bi) => (
            <div key={bi}>
              <p className="text-xs font-semibold text-muted-2">{block.title}</p>
              {block.exercises.map((ex, ei) => (
                <div key={ei} className="mt-1">
                  <p className="text-sm font-semibold">{ex.name}</p>
                  {ex.rows.map((row) => (
                    <div key={row.schemaRowId} className="mt-1 flex items-center gap-2">
                      <span className="w-20 text-xs text-muted">{row.seriesLabel ?? row.volume}</span>
                      <span className="w-16 text-xs text-muted-2">{row.intensity}</span>
                      <input
                        value={results[row.schemaRowId] ?? ''}
                        onChange={(e) => setResults((prev) => ({ ...prev, [row.schemaRowId]: e.target.value }))}
                        placeholder="—"
                        className="h-9 flex-1 rounded border border-line px-2 text-sm"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
          <label className="mt-2 flex flex-col gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">Opmerking (optioneel)</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full rounded-xl border border-line bg-white p-3 text-sm" />
          </label>
        </div>

        <div className="flex w-[460px] shrink-0 flex-col gap-2.5 rounded-2xl border border-line bg-bg p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Klacht (optioneel)</p>
          <div className="flex gap-4">
            <BodyMap onPick={(p) => setPoints((prev) => [...prev, { ...p, painLevel: null }])} />
            <div className="flex-1">
              {points.length === 0 && <p className="text-sm text-muted">Tik op het lichaam als je ergens pijn voelde.</p>}
              {points.map((p, i) => (
                <div key={i} className="mb-3">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setPoints((prev) => prev.filter((_, pi) => pi !== i))}
                      className="rounded-full bg-chip px-3 py-[7px] text-xs font-semibold"
                    >
                      {p.bodyLocation} {p.side !== 'n.v.t.' ? p.side : ''} ✕
                    </button>
                    <span className="text-xs font-bold text-accent-text">{p.painLevel ?? '–'}/10</span>
                  </div>
                  <div className="mt-1.5 flex gap-1">
                    {Array.from({ length: 10 }, (_, n) => n + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPoints((prev) => prev.map((pt, pi) => (pi === i ? { ...pt, painLevel: n } : pt)))}
                        className={`h-[34px] flex-1 rounded-lg text-xs font-bold ${p.painLevel !== null && n <= p.painLevel ? 'bg-accent text-white' : 'bg-accent-soft text-accent-text'}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {points.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {KIND_OPTIONS.map((opt) => (
                    <Chip key={opt.value} label={opt.label} selected={kind === opt.value} onClick={() => setKind(kind === opt.value ? null : opt.value)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex gap-2.5">
        <Button variant="outline" className="flex-1" onClick={onClose}>
          Annuleren
        </Button>
        <Button variant="primary" className="flex-1" disabled={saving} onClick={save}>
          Opslaan
        </Button>
      </div>
    </Dialog>
  )
}
