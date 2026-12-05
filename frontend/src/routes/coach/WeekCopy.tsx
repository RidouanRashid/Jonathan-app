import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { addWeeks, isoWeekKey, mondayOfIsoWeek, startOfIsoWeek, weekLabel } from '../../lib/isoWeek'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { WeekCopyDesktop } from './WeekCopyDesktop'

interface Training {
  id: number
  title: string
  status: string
  groupName: string | null
}
interface NavState {
  week?: string
  groupId?: number | null
}

// Figma 2.4 "Week kopiëren" (node 159:1386).
export function WeekCopy() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const location = useLocation()
  const state = (location.state as NavState | null) ?? {}
  const fromWeek = state.week ?? isoWeekKey(new Date())
  const anchor = new Date()

  const [trainings, setTrainings] = useState<Training[]>([])
  const [targetWeeks, setTargetWeeks] = useState<string[]>([])
  const [copyTimesLocation, setCopyTimesLocation] = useState(true)
  const [copyNotes, setCopyNotes] = useState(false)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState<number | null>(null)

  useEffect(() => {
    apiFetch<{ trainings: Training[] }>(`/trainings?week=${fromWeek}${state.groupId ? `&group_id=${state.groupId}` : ''}`).then((res) =>
      setTrainings(res.trainings),
    )
  }, [fromWeek]);

  // Volgende 6 weken als keuzeopties, zoals Figma's chip-rij.
  const options = Array.from({ length: 6 }, (_, i) => addWeeks(startOfIsoWeek(anchor), i + 1)).map((d) => isoWeekKey(d))

  if (isDesktop) {
    return <WeekCopyDesktop fromWeek={fromWeek} targetOptions={options} trainings={trainings} groupId={state.groupId} navigate={navigate} />
  }

  function toggleWeek(week: string) {
    setTargetWeeks((prev) => (prev.includes(week) ? prev.filter((w) => w !== week) : [...prev, week]))
  }

  async function copy() {
    setSaving(true)
    try {
      const res = await apiFetch<{ trainingsCopied: number }>('/trainings/weeks/copy', {
        method: 'POST',
        body: JSON.stringify({
          from_week: fromWeek,
          to_weeks: targetWeeks,
          group_id: state.groupId ?? undefined,
          copy_times_location: copyTimesLocation,
          copy_notes: copyNotes,
        }),
      })
      setDone(res.trainingsCopied)
      setTimeout(() => navigate('/planning'), 1200)
    } finally {
      setSaving(false)
    }
  }

  const restDays = 7 - trainings.length

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Week kopiëren" subtitle={weekLabel(mondayOfIsoWeek(fromWeek))} onBack={() => navigate(-1)} />

      <div className="mt-4 rounded-lg bg-card p-3">
        <p className="text-xs font-semibold text-muted">WAT KOPIEER JE</p>
        <p className="mt-1 font-semibold">
          {trainings.length} trainingen{restDays > 0 ? ` + ${restDays} rustdagen` : ''}
        </p>
        <p className="text-xs text-muted">{trainings.map((t) => t.title).join(', ') || 'Geen trainingen in deze week'}</p>
      </div>

      <p className="mt-4 text-xs font-semibold text-muted">NAAR WELKE WEKEN?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((week) => (
          <Chip key={week} label={`Week ${week.split('-W')[1]}`} selected={targetWeeks.includes(week)} onClick={() => toggleWeek(week)} />
        ))}
      </div>

      <div className="mt-4 rounded-lg bg-card p-3">
        <p className="mb-2 text-xs font-semibold text-muted">WAT NEEM JE MEE?</p>
        <div className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm">Oefeningen en doelen</span>
            <span className="block text-xs text-muted">Altijd</span>
          </span>
          <input type="checkbox" checked disabled className="h-5 w-5 accent-ink opacity-50" />
        </div>
        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm">Tijden en locatie</span>
            <span className="block text-xs text-muted">Zelfde dag en tijd</span>
          </span>
          <input type="checkbox" checked={copyTimesLocation} onChange={(e) => setCopyTimesLocation(e.target.checked)} className="h-5 w-5 accent-ink" />
        </label>
        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm">Opmerkingen voor atleten</span>
            <span className="block text-xs text-muted">Meestal per week anders</span>
          </span>
          <input type="checkbox" checked={copyNotes} onChange={(e) => setCopyNotes(e.target.checked)} className="h-5 w-5 accent-ink" />
        </label>
      </div>

      <p className="mt-4 rounded-lg bg-subtle p-3 text-xs text-muted">
        De kopie komt als Concept in je planning. Atleten zien niets tot jij publiceert.
      </p>

      {done !== null && <p className="mt-3 text-sm font-semibold text-success">{done} trainingen gekopieerd.</p>}

      <Button variant="primary" className="mt-6 w-full" disabled={saving || targetWeeks.length === 0} onClick={copy}>
        Kopiëren naar {targetWeeks.length} {targetWeeks.length === 1 ? 'week' : 'weken'}
      </Button>
    </div>
  )
}
