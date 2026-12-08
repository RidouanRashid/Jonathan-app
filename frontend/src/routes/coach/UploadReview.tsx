import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { CoachLayout } from './CoachLayout'
import { UploadReviewDesktop } from './UploadReviewDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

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

// Figma 2.12 "Uploaden – controleren" (node 11:419).
export function UploadReview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [filename, setFilename] = useState('')
  const [trainings, setTrainings] = useState<TrainingGroup[]>([])
  const [expanded, setExpanded] = useState<number | null>(null)
  const [edits, setEdits] = useState<Record<number, Partial<Row>>>({})
  const [groupDates, setGroupDates] = useState<Record<number, { date: string; time: string }>>({})

  async function load() {
    const data = await apiFetch<{ filename: string; trainings: TrainingGroup[] }>(`/uploads/${id}`)
    setFilename(data.filename)
    setTrainings(data.trainings)
  }

  useEffect(() => {
    load()
  }, [id])

  const allRows = trainings.flatMap((t) => t.rows)
  const doneCount = allRows.filter((r) => !r.needsReview).length
  const reviewCount = allRows.length - doneCount

  async function saveRow(row: Row) {
    const edit = edits[row.id]
    if (!edit) return
    await apiFetch(`/upload-rows/${row.id}`, { method: 'PUT', body: JSON.stringify(edit) })
    setEdits((prev) => {
      const next = { ...prev }
      delete next[row.id]
      return next
    })
    load()
  }

  // "Tekst plakken"/PDF/foto leveren nooit een datum op (ScheduleRowParser kent geen
  // date/time-veld) — zonder dit zou assign() deze rijen altijd stilzwijgend overslaan.
  // Hergebruikt de al bestaande PUT /upload-rows/:id (die date/time al accepteerde, alleen
  // nooit vanuit de UI aangeroepen) om in één keer alle rijen in de "Onbekende datum"-groep
  // dezelfde datum te geven.
  async function saveGroupDate(ti: number, training: TrainingGroup) {
    const draft = groupDates[ti]
    if (!draft?.date) return
    await Promise.all(
      training.rows.map((row) =>
        apiFetch(`/upload-rows/${row.id}`, { method: 'PUT', body: JSON.stringify({ date: draft.date, time: draft.time || undefined }) }),
      ),
    )
    load()
  }

  if (isDesktop) {
    return (
      <CoachLayout>
        <UploadReviewDesktop id={id!} filename={filename} trainings={trainings} onReload={load} navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-24 text-ink">
      <TopBar title="Controleren" subtitle={`${filename} · ${trainings.length} trainingen`} onBack={() => navigate(-1)} />

      <div className="mt-3 flex gap-2">
        <Tag label={`${doneCount} klaar`} variant="success" />
        {reviewCount > 0 && <Tag label={`${reviewCount} controleren`} variant="accent" />}
      </div>

      <section className="mt-4">
        <p className="text-xs font-semibold text-muted">HERKENDE TRAININGEN</p>
        <div className="mt-2 flex flex-col gap-2">
          {trainings.map((training, ti) => {
            const needsReview = training.rows.some((r) => r.needsReview)
            return (
              <div key={ti} className={`rounded-lg border bg-card p-3 ${needsReview ? 'border-warn-line' : 'border-line'}`}>
                <button type="button" onClick={() => setExpanded(expanded === ti ? null : ti)} className="flex w-full items-center justify-between text-left">
                  <span>
                    <span aria-hidden="true">{needsReview ? '⚠' : '✓'}</span>{' '}
                    <span className="font-semibold">{training.date ?? 'Onbekende datum'}{training.time ? ` · ${training.time.slice(0, 5)}` : ''}</span>
                    <span className="block pl-5 text-xs text-muted">{training.rows.length} regels</span>
                  </span>
                </button>

                {expanded === ti && (
                  <div className="mt-2 flex flex-col gap-2">
                    {training.date === null && (
                      <div className="flex flex-col gap-2 rounded-lg border-[1.5px] border-warn-line bg-warn-soft p-2">
                        <p className="text-xs font-semibold text-muted-2">
                          Geen datum gevonden in dit bestand — vul de datum in om er trainingen van te maken
                        </p>
                        <div className="flex gap-2">
                          <InputField
                            label="Datum"
                            type="date"
                            state="controleren"
                            value={groupDates[ti]?.date ?? ''}
                            onChange={(e) => setGroupDates((p) => ({ ...p, [ti]: { date: e.target.value, time: p[ti]?.time ?? '' } }))}
                          />
                          <InputField
                            label="Tijd (optioneel)"
                            type="time"
                            state="controleren"
                            value={groupDates[ti]?.time ?? ''}
                            onChange={(e) => setGroupDates((p) => ({ ...p, [ti]: { date: p[ti]?.date ?? '', time: e.target.value } }))}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={!groupDates[ti]?.date}
                          onClick={() => saveGroupDate(ti, training)}
                          className="text-xs font-semibold text-accent disabled:opacity-40"
                        >
                          Datum opslaan
                        </button>
                      </div>
                    )}
                    {training.rows.map((row) => (
                      <div key={row.id} className="border-t border-divider pt-2 text-sm">
                        {row.needsReview ? (
                          <>
                            <InputField
                              label={`Oefening/doel – niet gevonden in bestand`}
                              state="controleren"
                              value={edits[row.id]?.exercise ?? row.exercise ?? ''}
                              onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], exercise: e.target.value } }))}
                            />
                            <div className="mt-1 grid grid-cols-3 gap-1">
                              <input
                                placeholder="Volume"
                                defaultValue={row.volume ?? ''}
                                onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], volume: e.target.value } }))}
                                className="h-9 rounded border border-line px-2 text-xs"
                              />
                              <input
                                placeholder="Doel"
                                defaultValue={row.intensity ?? ''}
                                onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], intensity: e.target.value } }))}
                                className="h-9 rounded border border-line px-2 text-xs"
                              />
                              <input
                                placeholder="Rust"
                                defaultValue={row.rest ?? ''}
                                onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], rest: e.target.value } }))}
                                className="h-9 rounded border border-line px-2 text-xs"
                              />
                            </div>
                            {row.rawText && <p className="mt-1 text-xs text-muted">Bron: "{row.rawText}"</p>}
                            <button type="button" onClick={() => saveRow(row)} className="mt-1 text-xs font-semibold text-accent">
                              Opslaan
                            </button>
                          </>
                        ) : (
                          <p>
                            {row.exercise} · {row.volume} · {row.intensity} · {row.rest}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <div className="fixed bottom-0 left-0 right-0 bg-bg p-4">
        <Button variant="primary" className="w-full" onClick={() => navigate(`/upload/${id}/toewijzen`)}>
          Verder naar toewijzen
        </Button>
      </div>
    </div>
  )
}
