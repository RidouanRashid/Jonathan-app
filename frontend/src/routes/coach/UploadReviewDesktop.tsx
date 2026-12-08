import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { InputField } from '../../components/InputField'
import { apiFetch } from '../../lib/api'

interface Row {
  id: number
  exercise: string | null
  volume: string | null
  intensity: string | null
  rest: string | null
  needsReview: boolean
  rawText: string | null
}
interface TrainingGroup {
  date: string | null
  time: string | null
  rows: Row[]
}

// 8.15 "Controleren" (node 202:2587): laptop/web legt de herkende trainingen als lijst
// links neer met een detailpaneel rechts voor de geselecteerde training i.p.v. een
// uitklapbare lijst — hergebruikt dezelfde /uploads/:id en /upload-rows/:rowId-data als
// UploadReview.tsx. Figma's "Fouten"-tegel is niet gebouwd: er bestaat geen apart
// foutstatus-concept naast needsReview, dus een derde tegel zou altijd "0" tonen.
export function UploadReviewDesktop({
  id,
  filename,
  trainings,
  onReload,
  navigate,
}: {
  id: string
  filename: string
  trainings: TrainingGroup[]
  onReload: () => void
  navigate: ReturnType<typeof useNavigate>
}) {
  const [selected, setSelected] = useState(0)
  const [edits, setEdits] = useState<Record<number, Partial<Row>>>({})
  const [groupDate, setGroupDate] = useState<{ date: string; time: string }>({ date: '', time: '' })

  const allRows = trainings.flatMap((t) => t.rows)
  const reviewCount = allRows.filter((r) => r.needsReview).length
  const current = trainings[selected] as TrainingGroup | undefined

  async function saveRow(row: Row) {
    const edit = edits[row.id]
    if (!edit) return
    await apiFetch(`/upload-rows/${row.id}`, { method: 'PUT', body: JSON.stringify(edit) })
    setEdits((prev) => {
      const next = { ...prev }
      delete next[row.id]
      return next
    })
    onReload()
  }

  // Zelfde reden als UploadReview.tsx (mobiel): "Tekst plakken"/PDF/foto leveren nooit een
  // datum op, dus zonder dit slaat assign() deze rijen altijd stilzwijgend over. Hergebruikt
  // de al bestaande PUT /upload-rows/:id (die date/time al accepteerde) voor alle rijen in de
  // "Onbekende datum"-groep tegelijk.
  async function saveGroupDate(training: TrainingGroup) {
    if (!groupDate.date) return
    await Promise.all(
      training.rows.map((row) =>
        apiFetch(`/upload-rows/${row.id}`, { method: 'PUT', body: JSON.stringify({ date: groupDate.date, time: groupDate.time || undefined }) }),
      ),
    )
    setGroupDate({ date: '', time: '' })
    onReload()
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">{filename}</p>
          <h1 className="font-heading text-[28px] font-bold">Controleren</h1>
        </div>
        <Button variant="outline" onClick={() => navigate('/upload')}>
          Ander bestand
        </Button>
        <Button variant="primary" onClick={() => navigate(`/upload/${id}/toewijzen`)}>
          Verder naar toewijzen
        </Button>
      </div>

      <div className="mt-4 flex gap-3 font-bold">
        <div className="flex-1 rounded-[14px] border border-line bg-card px-4 py-3.5">
          <p className="text-xs font-normal text-muted">Trainingen herkend</p>
          <p className="font-heading text-2xl" data-testid="trainings-count">
            {trainings.length}
          </p>
        </div>
        <div className="flex-1 rounded-[14px] border border-line bg-card px-4 py-3.5">
          <p className="text-xs font-normal text-muted">Om te checken</p>
          <p className="font-heading text-2xl" data-testid="review-count">
            {reviewCount}
          </p>
        </div>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex w-[420px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Trainingen</p>
          {trainings.map((training, ti) => {
            const needsReview = training.rows.some((r) => r.needsReview)
            return (
              <button
                key={ti}
                type="button"
                onClick={() => setSelected(ti)}
                className={`flex items-center gap-2.5 border-t py-[11px] text-left first:border-t-0 ${
                  selected === ti ? 'border-transparent rounded-[10px] bg-accent-soft px-2.5 -mx-2.5' : 'border-divider'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {training.date ?? 'Onbekende datum'}
                    {training.time ? ` · ${training.time.slice(0, 5)}` : ''}
                  </span>
                  <span className="block text-xs text-muted">{training.rows.length} regels</span>
                </span>
                {needsReview && <Tag label="Check" variant="accent" />}
              </button>
            )
          })}
        </div>

        {current && (
          <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
            <p className="font-heading text-base font-bold">
              {current.date ?? 'Onbekende datum'}
              {current.time ? ` · ${current.time.slice(0, 5)}` : ''}
            </p>
            {current.date === null && (
              <div className="flex flex-col gap-2 rounded-xl border-[1.5px] border-warn-line bg-warn-soft p-3">
                <p className="text-xs font-semibold text-muted-2">
                  Geen datum gevonden in dit bestand — vul de datum in om er trainingen van te maken
                </p>
                <div className="flex gap-2">
                  <InputField
                    label="Datum"
                    type="date"
                    state="controleren"
                    value={groupDate.date}
                    onChange={(e) => setGroupDate((p) => ({ ...p, date: e.target.value }))}
                  />
                  <InputField
                    label="Tijd (optioneel)"
                    type="time"
                    state="controleren"
                    value={groupDate.time}
                    onChange={(e) => setGroupDate((p) => ({ ...p, time: e.target.value }))}
                  />
                </div>
                <button
                  type="button"
                  disabled={!groupDate.date}
                  onClick={() => saveGroupDate(current)}
                  className="text-xs font-bold text-accent disabled:opacity-40"
                >
                  Datum opslaan
                </button>
              </div>
            )}
            {current.rows.map((row) => (
              <div key={row.id} className="border-t border-divider pt-3 text-sm first:border-t-0 first:pt-0">
                {row.needsReview ? (
                  <>
                    <InputField
                      label="Oefening/doel – niet gevonden in bestand"
                      state="controleren"
                      value={edits[row.id]?.exercise ?? row.exercise ?? ''}
                      onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], exercise: e.target.value } }))}
                    />
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      <input
                        placeholder="Volume"
                        defaultValue={row.volume ?? ''}
                        onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], volume: e.target.value } }))}
                        className="h-9 rounded border border-line bg-bg px-2 text-xs"
                      />
                      <input
                        placeholder="Doel"
                        defaultValue={row.intensity ?? ''}
                        onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], intensity: e.target.value } }))}
                        className="h-9 rounded border border-line bg-bg px-2 text-xs"
                      />
                      <input
                        placeholder="Rust"
                        defaultValue={row.rest ?? ''}
                        onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], rest: e.target.value } }))}
                        className="h-9 rounded border border-line bg-bg px-2 text-xs"
                      />
                    </div>
                    {row.rawText && <p className="mt-1.5 text-xs text-muted">Bron: &quot;{row.rawText}&quot;</p>}
                    <button type="button" onClick={() => saveRow(row)} className="mt-1.5 text-xs font-bold text-accent">
                      Opslaan
                    </button>
                  </>
                ) : (
                  <p className="text-ink-2">
                    {row.exercise} · {row.volume} · {row.intensity} · {row.rest}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
