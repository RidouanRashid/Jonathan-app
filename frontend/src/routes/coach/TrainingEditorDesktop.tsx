import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { AddBlockDialog, type BlockType } from './AddBlockDialog'
import { ExerciseDialog } from './ExerciseDialog'
import { CancelOrMoveDialog } from './CancelOrMoveDialog'

interface TrainingDetail {
  id: number
  title: string
  date: string | null
  time: string | null
  endTimeEstimate: string | null
  location: string | null
  status: 'concept' | 'gepubliceerd' | 'afgelast'
  noteForAthletes: string | null
  isCompetition: boolean
  expectedEffort: number | null
  blocks: Array<{
    id: number
    title: string
    subtitle: string | null
    icon: string | null
    exercises: Array<{
      id: number
      name: string
      rows: Array<{ id: number; seriesLabel: string | null; volume: string | null; intensity: string | null; rest: string | null }>
    }>
  }>
}
interface NavState {
  groupId?: number
  groupName?: string
}

// 8.10 "Training maken" (node 202:1680): laptop/web legt Training (velden + blokken) en
// Oefening-detail naast elkaar neer in Figma, maar hier blijft het bewerken van een
// oefening in de al-bestaande (en nu responsive) ExerciseDialog i.p.v. een 3e, permanent
// paneel dat dezelfde logica zou dupliceren. Naam/datum/tijd/locatie zijn hier wél
// bewerkbaar (mobiel toont ze alleen als vaste tegels): `TrainingController::update()`
// ondersteunde title/date/time/location al voor note_for_athletes, dit is dus een
// bestaande endpoint beter benut, geen nieuwe mutatie. Figma's "Begin met"-paneel blijft op
// zijn eigen /planning/sjabloon-kiezen-route (TemplatePickerDesktop.tsx) — dat is ook op
// mobiel al een apart scherm vóórdat de training bestaat.
export function TrainingEditorDesktop({
  training,
  navState,
  onReload,
  navigate,
}: {
  training: TrainingDetail
  navState: NavState
  onReload: () => void
  navigate: ReturnType<typeof useNavigate>
}) {
  const [title, setTitle] = useState(training.title)
  const [date, setDate] = useState(training.date ?? '')
  const [time, setTime] = useState(training.time?.slice(0, 5) ?? '')
  const [location, setLocation] = useState(training.location ?? '')
  const [note, setNote] = useState(training.noteForAthletes ?? '')
  const [addingBlock, setAddingBlock] = useState(false)
  const [exerciseDialogBlockId, setExerciseDialogBlockId] = useState<number | null>(null)
  const [showCancelMove, setShowCancelMove] = useState(false)

  async function patch(fields: Record<string, unknown>) {
    await apiFetch(`/trainings/${training.id}`, { method: 'PUT', body: JSON.stringify(fields) })
  }

  async function addBlock(block: { title: string; blockType: BlockType; strengthGoal: string | null }) {
    const res = await apiFetch<{ id: number }>(`/trainings/${training.id}/blocks`, {
      method: 'POST',
      body: JSON.stringify({ title: block.title, block_type: block.blockType, strength_goal: block.strengthGoal }),
    })
    setAddingBlock(false)
    setExerciseDialogBlockId(res.id)
  }

  async function saveAsConcept() {
    await patch({ note_for_athletes: note })
    navigate('/planning')
  }

  async function assign() {
    await patch({ note_for_athletes: note })
    await apiFetch(`/trainings/${training.id}/publish`, { method: 'POST', body: JSON.stringify({ group_id: navState.groupId, notify_athletes: true }) })
    navigate('/planning')
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">
            Planning
            {training.date ? ` › ${new Date(training.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'long' })}` : ''}
          </p>
          <h1 className="font-heading text-[28px] font-bold">Training maken</h1>
        </div>
        <Button variant="outline" onClick={saveAsConcept}>
          Opslaan als concept
        </Button>
        <Button variant="primary" onClick={assign}>
          Toewijzen
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Training</p>
          <InputField label="Naam" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={(e) => patch({ title: e.target.value })} state="focus" />
          <div className="flex gap-2.5">
            <InputField label="Datum" type="date" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => patch({ date: e.target.value })} />
            <InputField label="Tijd" type="time" value={time} onChange={(e) => setTime(e.target.value)} onBlur={(e) => patch({ time: e.target.value })} />
            <InputField label="Locatie" value={location} onChange={(e) => setLocation(e.target.value)} onBlur={(e) => patch({ location: e.target.value })} />
          </div>

          {training.blocks.map((block) => (
            <div key={block.id}>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">
                {block.title}
                {block.subtitle ? ` · ${block.subtitle}` : ''}
              </p>
              <div className="mt-1.5 overflow-hidden rounded-[10px] border border-line">
                {block.exercises.flatMap((ex) =>
                  ex.rows.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => setExerciseDialogBlockId(block.id)}
                      className="flex w-full items-center gap-2 border-t border-divider px-3 py-[7px] text-left text-[13px] first:border-t-0"
                    >
                      <span className="flex-1 font-semibold">{row.seriesLabel ? `${ex.name} ${row.seriesLabel}` : ex.name}</span>
                      <span className="w-14 text-right text-muted">{row.volume}</span>
                      <span className="w-[72px] text-right font-bold">{row.intensity}</span>
                      <span className="w-[52px] text-right text-muted-2">{row.rest}</span>
                    </button>
                  )),
                )}
              </div>
              <button type="button" onClick={() => setExerciseDialogBlockId(block.id)} className="mt-1.5 w-full rounded border border-dashed border-border py-2 text-xs">
                + Oefening toevoegen
              </button>
            </div>
          ))}

          <button type="button" onClick={() => setAddingBlock(true)} className="w-full rounded-xl border border-dashed border-border py-3 text-sm font-semibold">
            + Blok toevoegen
          </button>

          <label className="mt-2 flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-2">Opmerking voor atleten</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={(e) => patch({ note_for_athletes: e.target.value })}
              rows={3}
              className="w-full rounded-xl border border-line bg-bg p-3 text-sm"
            />
          </label>
        </div>

        <div className="flex w-[360px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Instellingen</p>
          <label className="flex items-center justify-between py-1">
            <span>
              <span className="block text-sm font-semibold">Dit is een wedstrijd</span>
              <span className="block text-xs text-muted">Toont &quot;Wedstrijd afronden&quot; i.p.v. het gewone afrond-scherm</span>
            </span>
            <input
              type="checkbox"
              checked={training.isCompetition}
              onChange={(e) => patch({ is_competition: e.target.checked }).then(onReload)}
              className="h-5 w-5 accent-ink"
            />
          </label>

          <div>
            <p className="text-sm font-semibold">Verwachte zwaarte (optioneel)</p>
            <p className="text-xs text-muted">Getoond als voorstel bij het afronden</p>
            <div className="mt-2 flex gap-1">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => patch({ expected_effort: training.expectedEffort === n ? null : n }).then(onReload)}
                  className={`h-8 flex-1 rounded text-xs font-bold ${training.expectedEffort === n ? 'bg-accent text-white' : 'bg-chip text-ink'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {training.status !== 'afgelast' && (
            <button type="button" onClick={() => setShowCancelMove(true)} className="text-left text-[13px] font-bold text-accent">
              Training afgelasten of verplaatsen ›
            </button>
          )}
        </div>
      </div>

      {addingBlock && <AddBlockDialog onClose={() => setAddingBlock(false)} onCreate={addBlock} />}
      {exerciseDialogBlockId !== null && (
        <ExerciseDialog
          blockId={exerciseDialogBlockId}
          onClose={() => setExerciseDialogBlockId(null)}
          onSaved={() => {
            setExerciseDialogBlockId(null)
            onReload()
          }}
        />
      )}
      {showCancelMove && (
        <CancelOrMoveDialog
          trainingId={training.id}
          title={training.title}
          subtitle={[training.date, training.time?.slice(0, 5), navState.groupName].filter(Boolean).join(' · ')}
          onClose={() => setShowCancelMove(false)}
          onDone={() => navigate('/planning')}
        />
      )}
    </div>
  )
}
