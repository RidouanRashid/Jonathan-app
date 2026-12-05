import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag, type TagVariant } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { DAY_NAMES, weekLabel } from '../../lib/isoWeek'
import { CancelOrMoveDialog } from './CancelOrMoveDialog'
import { WeekPickerDialog } from './WeekPickerDialog'

interface Training {
  id: number
  title: string
  date: string
  time: string | null
  status: 'concept' | 'gepubliceerd' | 'afgelast'
  groupId: number | null
  groupName: string | null
  athleteCount: number
}
interface TrainingDetail {
  id: number
  title: string
  date: string | null
  time: string | null
  endTimeEstimate: string | null
  location: string | null
  status: 'concept' | 'gepubliceerd' | 'afgelast'
  blocks: Array<{
    title: string
    exercises: Array<{ name: string; rows: Array<{ seriesLabel: string | null; volume: string | null; intensity: string | null; rest: string | null }> }>
  }>
}

const STATUS_VARIANT: Record<Training['status'], TagVariant> = { concept: 'neutral', gepubliceerd: 'success', afgelast: 'accent' }
const STATUS_LABEL: Record<Training['status'], string> = { concept: 'Concept', gepubliceerd: 'Gepubliceerd', afgelast: 'Afgelast' }

// 8.8 "Planning – week" (node 189:1503): laptop/web legt de week als 7-koloms raster neer
// i.p.v. de mobiele verticale lijst, met een detailpaneel rechts voor de geselecteerde dag
// i.p.v. ernaartoe te navigeren — hergebruikt dezelfde /trainings-data als WeekPlanning.tsx.
export function PlanningWeekDesktop({
  anchor,
  onAnchorChange,
  days,
  activeGroup,
  groups,
  navigate,
}: {
  anchor: Date
  onAnchorChange: (date: Date) => void
  days: Array<{ date: Date; dateStr: string; training: Training | undefined }>
  activeGroup: number | null
  groups: Array<{ id: number; name: string }>
  navigate: ReturnType<typeof useNavigate>
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<TrainingDetail | null>(null)
  const [showCancelMove, setShowCancelMove] = useState(false)
  const [showWeekPicker, setShowWeekPicker] = useState(false)

  useEffect(() => {
    if (selectedId === null) {
      setDetail(null)
      return
    }
    apiFetch<TrainingDetail>(`/trainings/${selectedId}`).then(setDetail)
  }, [selectedId])

  const selectedTraining = days.find((d) => d.training?.id === selectedId)?.training

  async function assign() {
    if (!selectedTraining) return
    await apiFetch(`/trainings/${selectedTraining.id}/publish`, {
      method: 'POST',
      body: JSON.stringify({ group_id: selectedTraining.groupId, notify_athletes: true }),
    })
    setSelectedId(null)
    setSelectedId(selectedTraining.id)
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <h1 className="font-heading text-[26px] font-bold">Planning</h1>
          <button type="button" onClick={() => setShowWeekPicker(true)} className="text-sm font-semibold text-muted-2 underline decoration-dotted">
            {weekLabel(anchor)}
            {activeGroup ? ` · ${groups.find((g) => g.id === activeGroup)?.name ?? ''}` : ''}
          </button>
        </div>
        <Button variant="outline" onClick={() => navigate('/planning/week-kopieren', { state: { groupId: activeGroup } })}>
          Week kopiëren
        </Button>
        <Button variant="primary" onClick={() => navigate('/planning/sjabloon-kiezen', { state: { groupId: activeGroup ?? undefined } })}>
          + Training
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex flex-1 gap-2.5">
          {days.map(({ date, dateStr, training }, i) => (
            <div key={dateStr} className="flex flex-1 flex-col gap-2 rounded-[14px] border border-line bg-card p-2">
              <p className="text-[13px] font-bold text-muted">
                {DAY_NAMES[i]} {date.getDate()}
              </p>
              {training ? (
                <button
                  type="button"
                  onClick={() => setSelectedId(training.id)}
                  className={`flex w-full flex-col gap-1 rounded-[10px] p-2.5 text-left ${
                    selectedId === training.id ? 'border border-accent bg-accent-soft' : 'border border-line bg-bg'
                  }`}
                >
                  <span className="text-[13px] font-bold leading-[17px]">{training.title}</span>
                  <span className="text-[11px] text-muted-2">
                    {training.time?.slice(0, 5) ?? training.groupName ?? ''}
                    {training.time ? ` · ${training.athleteCount} atleten` : ''}
                  </span>
                  <Tag label={STATUS_LABEL[training.status]} variant={STATUS_VARIANT[training.status]} />
                </button>
              ) : (
                <div className="flex w-full justify-center rounded-[10px] bg-subtle p-2">
                  <span className="text-xs font-semibold text-muted">Rust</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {selectedTraining && detail && (
          <div className="flex w-[480px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card p-[18px]">
            <p className="font-heading text-xl font-bold">{detail.title}</p>
            <p className="text-[13px] text-muted-2">
              {detail.date && new Date(detail.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'long' })}
              {detail.time ? ` · ${detail.time.slice(0, 5)}–${detail.endTimeEstimate?.slice(0, 5) ?? '—'}` : ''}
              {detail.location ? ` · ${detail.location}` : ''}
            </p>
            {detail.blocks.map((block, bi) => (
              <div key={bi}>
                <p className="text-sm font-bold">{block.title}</p>
                <div className="mt-1 overflow-hidden rounded-[10px] border border-line">
                  {block.exercises.flatMap((ex) =>
                    ex.rows.map((row, ri) => (
                      <div key={`${bi}-${ri}`} className="flex items-center gap-2 border-t border-divider px-3 py-[7px] text-[13px] first:border-t-0">
                        <span className="flex-1 font-semibold">{ri === 0 ? ex.name : row.seriesLabel}</span>
                        <span className="w-14 text-right text-muted">{row.volume}</span>
                        <span className="w-[72px] text-right font-bold">{row.intensity}</span>
                        <span className="w-[52px] text-right text-muted-2">{row.rest}</span>
                      </div>
                    )),
                  )}
                </div>
              </div>
            ))}

            {detail.status !== 'afgelast' && (
              <button type="button" onClick={() => setShowCancelMove(true)} className="text-left text-[13px] font-bold text-accent">
                Afgelasten of verplaatsen ›
              </button>
            )}
            <button type="button" onClick={() => navigate(`/training/${detail.id}/bewerken`)} className="text-left text-[13px] font-bold text-accent">
              Volledig bewerken (incl. per atleet aanpassen) ›
            </button>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setSelectedId(null)}>
                Sluiten
              </Button>
              <Button variant="primary" className="flex-1" onClick={assign}>
                Toewijzen
              </Button>
            </div>
          </div>
        )}
      </div>

      {showWeekPicker && (
        <WeekPickerDialog
          onClose={() => setShowWeekPicker(false)}
          onSelect={(weekStart) => {
            onAnchorChange(weekStart)
            setShowWeekPicker(false)
          }}
        />
      )}

      {showCancelMove && selectedTraining && (
        <CancelOrMoveDialog
          trainingId={selectedTraining.id}
          title={selectedTraining.title}
          subtitle={[selectedTraining.date, selectedTraining.time?.slice(0, 5), selectedTraining.groupName].filter(Boolean).join(' · ')}
          onClose={() => setShowCancelMove(false)}
          onDone={() => {
            setShowCancelMove(false)
            setSelectedId(null)
          }}
        />
      )}
    </div>
  )
}
