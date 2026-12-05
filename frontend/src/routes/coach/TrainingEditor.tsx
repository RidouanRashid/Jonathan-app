import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { SchemaRow } from '../../components/SchemaRow'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { AddBlockDialog, type BlockType } from './AddBlockDialog'
import { ExerciseDialog } from './ExerciseDialog'
import { CancelOrMoveDialog } from './CancelOrMoveDialog'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { TrainingEditorDesktop } from './TrainingEditorDesktop'
import { CoachLayout } from './CoachLayout'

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
  date?: string
  groupId?: number
  groupName?: string
  sourceTemplateId?: number | null
}

// Figma 2.6 "Training maken" (node 10:327). Blok toevoegen (2.7) en Oefening bewerken/per
// serie (2.8/2.9) zijn hier dialogen binnen dit scherm, zoals in Figma (bottom sheets).
export function TrainingEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const location = useLocation()
  const navState = (location.state as NavState | null) ?? {}

  const [training, setTraining] = useState<TrainingDetail | null>(null)
  const [note, setNote] = useState('')
  const [addingBlockTo, setAddingBlockTo] = useState<'new' | null>(null)
  const [exerciseDialogBlockId, setExerciseDialogBlockId] = useState<number | null>(null)
  const [showCancelMove, setShowCancelMove] = useState(false)
  const creating = useRef(false)

  async function load(trainingId: number) {
    const data = await apiFetch<TrainingDetail>(`/trainings/${trainingId}`)
    setTraining(data)
    setNote(data.noteForAthletes ?? '')
  }

  useEffect(() => {
    if (id) {
      load(Number(id))
      return
    }
    // StrictMode voert deze effect twee keer uit bij mount; zonder guard zou dat twee keer
    // een training aanmaken (en twee races om de navigate(replace:true) "winnen").
    if (creating.current) return
    creating.current = true
    // Nieuwe training aanmaken (evt. vanuit een sjabloon) en meteen doorzetten naar de
    // "echte" route /training/:id/bewerken.
    apiFetch<{ id: number }>('/trainings', {
      method: 'POST',
      body: JSON.stringify({
        title: navState.groupName ? `Training ${navState.groupName}` : 'Nieuwe training',
        date: navState.date,
        group_id: navState.groupId,
        source_template_id: navState.sourceTemplateId ?? undefined,
      }),
    }).then((res) => navigate(`/training/${res.id}/bewerken`, { replace: true, state: navState }))
  }, [id])

  if (!training) return null

  if (isDesktop) {
    return (
      <CoachLayout>
        <TrainingEditorDesktop training={training} navState={navState} onReload={() => load(training.id)} navigate={navigate} />
      </CoachLayout>
    )
  }

  async function addBlock(block: { title: string; blockType: BlockType; strengthGoal: string | null }) {
    const res = await apiFetch<{ id: number }>(`/trainings/${training!.id}/blocks`, {
      method: 'POST',
      body: JSON.stringify({ title: block.title, block_type: block.blockType, strength_goal: block.strengthGoal }),
    })
    setAddingBlockTo(null)
    setExerciseDialogBlockId(res.id)
  }

  async function saveNote() {
    await apiFetch(`/trainings/${training!.id}`, { method: 'PUT', body: JSON.stringify({ note_for_athletes: note }) })
  }

  async function saveAsConcept() {
    await saveNote()
    navigate('/planning')
  }

  async function assign() {
    await saveNote()
    await apiFetch(`/trainings/${training!.id}/publish`, {
      method: 'POST',
      body: JSON.stringify({ group_id: navState.groupId, notify_athletes: true }),
    })
    navigate('/planning')
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-24 text-ink">
      <TopBar title="Training maken" subtitle={[training.date, navState.groupName].filter(Boolean).join(' · ') || undefined} onBack={() => navigate(-1)} />

      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-lg bg-card p-2">
          <p className="text-xs text-muted">Start</p>
          <p className="font-semibold">{training.time?.slice(0, 5) ?? '–'}</p>
        </div>
        <div className="rounded-lg bg-card p-2">
          <p className="text-xs text-muted">Klaar ±</p>
          <p className="font-semibold">{training.endTimeEstimate?.slice(0, 5) ?? '–'}</p>
        </div>
        <div className="rounded-lg bg-card p-2">
          <p className="text-xs text-muted">Locatie</p>
          <p className="font-semibold">{training.location ?? '–'}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {training.blocks.map((block) => (
          <div key={block.id} className="rounded-lg bg-card p-3">
            <p className="font-heading font-bold">{block.title}</p>
            {block.subtitle && <p className="text-xs text-muted">{block.subtitle}</p>}
            {block.exercises.map((ex) =>
              ex.rows.map((row) => (
                <button key={row.id} type="button" onClick={() => setExerciseDialogBlockId(block.id)} className="block w-full">
                  <SchemaRow
                    role="regel"
                    oefening={row.seriesLabel ? `${ex.name} ${row.seriesLabel}` : ex.name}
                    volume={row.volume ?? ''}
                    doel={row.intensity ?? ''}
                    rust={row.rest ?? ''}
                  />
                </button>
              )),
            )}
            <button
              type="button"
              onClick={() => setExerciseDialogBlockId(block.id)}
              className="mt-2 w-full rounded border border-dashed border-border py-2 text-xs"
            >
              + Oefening toevoegen
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setAddingBlockTo('new')}
          className="w-full rounded-lg border border-dashed border-border py-3 text-sm font-semibold"
        >
          + Blok toevoegen
        </button>
      </div>

      <div className="mt-4">
        <label className="block text-xs font-semibold text-muted">Opmerking voor atleten</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={saveNote}
          rows={3}
          className="mt-1 w-full rounded-lg border border-line bg-white p-3 text-sm"
        />
      </div>

      <label className="mt-4 flex items-center justify-between rounded-lg bg-card p-3">
        <span>
          <span className="block text-sm font-semibold">Dit is een wedstrijd</span>
          <span className="block text-xs text-muted">Toont "Wedstrijd afronden" in plaats van het gewone afrond-scherm</span>
        </span>
        <input
          type="checkbox"
          checked={training.isCompetition}
          onChange={async (e) => {
            setTraining({ ...training, isCompetition: e.target.checked })
            await apiFetch(`/trainings/${training.id}`, { method: 'PUT', body: JSON.stringify({ is_competition: e.target.checked }) })
          }}
          className="h-5 w-5 accent-ink"
        />
      </label>

      <div className="mt-4 rounded-lg bg-card p-3">
        <p className="text-sm font-semibold">Verwachte zwaarte (optioneel)</p>
        <p className="text-xs text-muted">Getoond als voorstel bij het afronden — "Voorgesteld: {'{cijfer}'}, zoals je coach verwachtte"</p>
        <div className="mt-2 flex gap-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={async () => {
                const next = training.expectedEffort === n ? null : n
                setTraining({ ...training, expectedEffort: next })
                await apiFetch(`/trainings/${training.id}`, { method: 'PUT', body: JSON.stringify({ expected_effort: next }) })
              }}
              className={`h-9 flex-1 rounded-lg text-sm font-bold ${training.expectedEffort === n ? 'bg-accent text-white' : 'bg-chip text-ink'}`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {training.status !== 'afgelast' && (
        <button type="button" onClick={() => setShowCancelMove(true)} className="mt-4 block text-sm text-accent">
          Training afgelasten of verplaatsen
        </button>
      )}

      <div className="fixed bottom-0 left-0 right-0 flex gap-2 bg-bg p-4">
        <Button variant="outline" className="flex-1" onClick={saveAsConcept}>
          Concept
        </Button>
        <Button variant="primary" className="flex-1" onClick={assign}>
          Toewijzen
        </Button>
      </div>

      {addingBlockTo && <AddBlockDialog onClose={() => setAddingBlockTo(null)} onCreate={addBlock} />}
      {exerciseDialogBlockId !== null && (
        <ExerciseDialog
          blockId={exerciseDialogBlockId}
          onClose={() => setExerciseDialogBlockId(null)}
          onSaved={() => {
            setExerciseDialogBlockId(null)
            load(training.id)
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
