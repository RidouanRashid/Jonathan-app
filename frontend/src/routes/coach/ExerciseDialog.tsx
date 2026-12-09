import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Chip } from '../../components/Chip'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { ExercisePickerDialog } from './ExercisePickerDialog'

type IntensityType = 'percentage_1rm' | 'kg' | 'rpe' | 'time'
const INTENSITY_LABEL: Record<IntensityType, string> = { percentage_1rm: '% 1RM', kg: 'kg', rpe: 'RPE', time: 'Tijd' }
const CONTRACTIONS = ['Concentrisch', 'Excentrisch', 'Isometrisch']

interface SeriesRow {
  reps: string
  intensityValue: string
  rest: string
}

// Figma 2.8 "Oefening bewerken" (node 10:511) + 2.9 "Oefening – per serie" (node 88:801).
// Zelfde formulier, de segmented control schakelt tussen de twee sub-vormen.
export function ExerciseDialog({ blockId, onClose, onSaved }: { blockId: number; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState('')
  const [mode, setMode] = useState<'gelijk' | 'per_serie'>('gelijk')
  const [sets, setSets] = useState('')
  const [reps, setReps] = useState('')
  const [intensityType, setIntensityType] = useState<IntensityType>('percentage_1rm')
  const [intensityValue, setIntensityValue] = useState('')
  const [rest, setRest] = useState('')
  const [contractions, setContractions] = useState<string[]>([])
  const [series, setSeries] = useState<SeriesRow[]>([{ reps: '', intensityValue: '', rest: '' }])
  const [saving, setSaving] = useState(false)
  const [showLibrary, setShowLibrary] = useState(false)

  function toggleContraction(c: string) {
    setContractions((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
  }

  async function save() {
    if (!name.trim()) return
    setSaving(true)
    try {
      const exercise = await apiFetch<{ id: number }>(`/blocks/${blockId}/exercises`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          series_mode: mode,
          sets: mode === 'gelijk' ? sets || undefined : undefined,
          reps: mode === 'gelijk' ? reps || undefined : undefined,
          intensity_type: intensityType,
          intensity_value: mode === 'gelijk' ? intensityValue || undefined : undefined,
          rest: mode === 'gelijk' ? rest || undefined : undefined,
          contraction_types: contractions.length ? contractions : undefined,
        }),
      })

      if (mode === 'per_serie') {
        await apiFetch(`/exercises/${exercise.id}/series`, {
          method: 'POST',
          body: JSON.stringify({ series: series.map((s) => ({ reps: s.reps || null, intensity_value: s.intensityValue || null, rest: s.rest || null })) }),
        })
      }

      onSaved()
    } finally {
      setSaving(false)
    }
  }

  if (showLibrary) {
    return (
      <ExercisePickerDialog
        onClose={() => setShowLibrary(false)}
        onPick={(pickedName) => {
          setName(pickedName)
          setShowLibrary(false)
        }}
      />
    )
  }

  return (
    <Dialog onClose={onClose}>
      <h2 className="font-heading text-xl font-bold text-ink">Oefening</h2>

      <div className="mt-4">
        <InputField label="Oefening" value={name} onChange={(e) => setName(e.target.value)} state="focus" />
        <button type="button" onClick={() => setShowLibrary(true)} className="mt-1.5 text-xs font-bold text-accent">
          Kies uit de bibliotheek
        </button>
      </div>

      <div className="mt-3 flex overflow-hidden rounded-lg border border-line">
        <button
          type="button"
          onClick={() => setMode('gelijk')}
          className={`flex-1 py-2 text-sm font-semibold ${mode === 'gelijk' ? 'bg-ink text-white' : 'bg-white'}`}
        >
          Alle series gelijk
        </button>
        <button
          type="button"
          onClick={() => setMode('per_serie')}
          className={`flex-1 py-2 text-sm font-semibold ${mode === 'per_serie' ? 'bg-ink text-white' : 'bg-white'}`}
        >
          Per serie
        </button>
      </div>

      <div className="mt-3">
        <p className="mb-2 text-xs font-semibold text-muted">DOEL / INTENSITEIT</p>
        <div className="flex overflow-hidden rounded-lg border border-line">
          {(Object.keys(INTENSITY_LABEL) as IntensityType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setIntensityType(t)}
              className={`flex-1 py-2 text-xs font-semibold ${intensityType === t ? 'bg-ink text-white' : 'bg-white'}`}
            >
              {INTENSITY_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {mode === 'gelijk' ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <InputField label="Sets" value={sets} onChange={(e) => setSets(e.target.value)} />
          <InputField label="Herhalingen" value={reps} onChange={(e) => setReps(e.target.value)} />
          <InputField label="Waarde" value={intensityValue} onChange={(e) => setIntensityValue(e.target.value)} />
          <InputField label="Rust" value={rest} onChange={(e) => setRest(e.target.value)} />
        </div>
      ) : (
        <div className="mt-3">
          <div className="grid grid-cols-4 gap-1 text-xs font-semibold text-muted">
            <span>Serie</span>
            <span>Herh.</span>
            <span>{INTENSITY_LABEL[intensityType]}</span>
            <span>Rust</span>
          </div>
          {series.map((row, i) => (
            <div key={i} className="mt-1 grid grid-cols-4 gap-1">
              <span className="flex items-center text-sm">S{i + 1}</span>
              <input
                value={row.reps}
                onChange={(e) => setSeries((s) => s.map((r, idx) => (idx === i ? { ...r, reps: e.target.value } : r)))}
                className="h-9 rounded border border-line px-2 text-sm"
              />
              <input
                value={row.intensityValue}
                onChange={(e) => setSeries((s) => s.map((r, idx) => (idx === i ? { ...r, intensityValue: e.target.value } : r)))}
                className="h-9 rounded border border-line px-2 text-sm"
              />
              <input
                value={row.rest}
                onChange={(e) => setSeries((s) => s.map((r, idx) => (idx === i ? { ...r, rest: e.target.value } : r)))}
                className="h-9 rounded border border-line px-2 text-sm"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => setSeries((s) => [...s, { reps: '', intensityValue: '', rest: '' }])}
            className="mt-2 w-full rounded border border-dashed border-border py-2 text-sm"
          >
            + Serie toevoegen
          </button>
        </div>
      )}

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold text-muted">CONTRACTIEVORM (OPTIONEEL)</p>
        <div className="flex flex-wrap gap-2">
          {CONTRACTIONS.map((c) => (
            <Chip key={c} label={c} selected={contractions.includes(c)} onClick={() => toggleContraction(c)} />
          ))}
        </div>
      </div>

      <Button variant="primary" className="mt-4 w-full" disabled={saving || !name.trim()} onClick={save}>
        Opslaan
      </Button>
    </Dialog>
  )
}
