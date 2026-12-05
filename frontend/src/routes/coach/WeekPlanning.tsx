import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Chip } from '../../components/Chip'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { addWeeks, DAY_NAMES, isoWeekKey, startOfIsoWeek, toDateKey, weekLabel } from '../../lib/isoWeek'
import { CoachLayout } from './CoachLayout'
import { WeekPickerDialog } from './WeekPickerDialog'
import { PlanningWeekDesktop } from './PlanningWeekDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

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

interface Group {
  id: number
  name: string
}

const STATUS_VARIANT = { concept: 'neutral', gepubliceerd: 'success', afgelast: 'accent' } as const

// Figma 2.2 "Weekplanning" (node 10:225).
export function WeekPlanning() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [anchor, setAnchor] = useState(() => new Date())
  const [groups, setGroups] = useState<Group[]>([])
  const [activeGroup, setActiveGroup] = useState<number | null>(null)
  const [trainings, setTrainings] = useState<Training[]>([])
  const [showWeekPicker, setShowWeekPicker] = useState(false)

  useEffect(() => {
    apiFetch<{ groups: Group[] }>('/groups').then((res) => setGroups(res.groups))
  }, [])

  useEffect(() => {
    const params = new URLSearchParams({ week: isoWeekKey(anchor) })
    if (activeGroup) params.set('group_id', String(activeGroup))
    apiFetch<{ trainings: Training[] }>(`/trainings?${params.toString()}`).then((res) => setTrainings(res.trainings))
  }, [anchor, activeGroup])

  const monday = startOfIsoWeek(anchor)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    const dateStr = toDateKey(d)
    return { date: d, dateStr, training: trainings.find((t) => t.date === dateStr) }
  })

  if (isDesktop) {
    return (
      <CoachLayout>
        <PlanningWeekDesktop anchor={anchor} onAnchorChange={setAnchor} days={days} activeGroup={activeGroup} groups={groups} navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <CoachLayout>
      <div className="px-6 pt-12 text-ink">
        <p className="text-sm text-muted">{weekLabel(anchor)}</p>
        <h1 className="font-heading text-2xl font-bold">Planning</h1>

        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => setAnchor((a) => addWeeks(a, -1))} aria-label="Vorige week">
            ‹
          </button>
          <button
            type="button"
            onClick={() => setShowWeekPicker(true)}
            className="flex-1 text-center font-semibold"
          >
            {weekLabel(anchor)}
          </button>
          <button type="button" onClick={() => setAnchor((a) => addWeeks(a, 1))} aria-label="Volgende week">
            ›
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {groups.map((g) => (
            <Chip
              key={g.id}
              label={g.name}
              selected={activeGroup === g.id}
              onClick={() => setActiveGroup(activeGroup === g.id ? null : g.id)}
            />
          ))}
        </div>

        <div className="mt-4 divide-y divide-divider rounded-lg bg-card">
          {days.map(({ date, dateStr, training }, i) => (
            <button
              key={dateStr}
              type="button"
              onClick={() =>
                training
                  ? navigate(`/training/${training.id}/bewerken`)
                  : navigate('/planning/sjabloon-kiezen', {
                      state: { date: dateStr, groupId: activeGroup ?? undefined, groupName: groups.find((g) => g.id === activeGroup)?.name },
                    })
              }
              className="flex w-full items-center justify-between p-3 text-left"
            >
              <span className="w-8 shrink-0 text-xs font-semibold text-muted">
                {DAY_NAMES[i]} {date.getDate()}
              </span>
              {training ? (
                <>
                  <span className="flex-1 px-2">
                    <span className="block font-semibold">{training.title}</span>
                    <span className="block text-xs text-muted">
                      {training.time?.slice(0, 5)} · {training.athleteCount} atleten
                    </span>
                  </span>
                  <Tag label={training.status === 'gepubliceerd' ? 'Gepubliceerd' : training.status === 'concept' ? 'Concept' : 'Afgelast'} variant={STATUS_VARIANT[training.status]} />
                </>
              ) : (
                <span className="flex-1 px-2 text-sm text-muted">Rust</span>
              )}
            </button>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            onClick={() => navigate('/planning/week-kopieren', { state: { week: isoWeekKey(anchor), groupId: activeGroup } })}
            className="flex-1"
          >
            Week kopiëren
          </Button>
          <Button variant="outline" onClick={() => navigate('/upload')} className="flex-1">
            Uploaden
          </Button>
        </div>
      </div>

      {showWeekPicker && (
        <WeekPickerDialog
          onClose={() => setShowWeekPicker(false)}
          onSelect={(weekStart) => {
            setAnchor(weekStart)
            setShowWeekPicker(false)
          }}
        />
      )}
    </CoachLayout>
  )
}
