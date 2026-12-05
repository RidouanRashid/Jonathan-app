import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { weekLabel, mondayOfIsoWeek } from '../../lib/isoWeek'

interface Training {
  id: number
  title: string
  status: string
  groupName: string | null
}

// 8.11 "Week kopiëren" (node 202:1879): Figma toont dit als een modaal venster over 8.8
// heen; hier als eigen pagina op dezelfde /planning/week-kopieren-route, consistent met
// elk ander modaal scherm in deze retrofit. Figma's "Naar"-veld is één week; mobiel kan
// naar meerdere weken tegelijk kopiëren (chip-selectie) — dat blijft hier zo, een
// regressie naar maar 1 doelweek zou een bestaande functie weggooien. Figma's "Zelfde
// atleten en groepen"-schakelaar is niet gebouwd: `POST /trainings/weeks/copy` kent geen
// los veld hiervoor, de kopie is altijd al gescopet op dezelfde group_id als de bronweek.
export function WeekCopyDesktop({
  fromWeek,
  targetOptions,
  trainings,
  groupId,
  navigate,
}: {
  fromWeek: string
  targetOptions: string[]
  trainings: Training[]
  groupId: number | null | undefined
  navigate: ReturnType<typeof useNavigate>
}) {
  const [targetWeeks, setTargetWeeks] = useState<string[]>([])
  const [copyTimesLocation, setCopyTimesLocation] = useState(true)
  const [copyNotes, setCopyNotes] = useState(false)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState<number | null>(null)

  function toggleWeek(week: string) {
    setTargetWeeks((prev) => (prev.includes(week) ? prev.filter((w) => w !== week) : [...prev, week]))
  }

  async function copy() {
    setSaving(true)
    try {
      const res = await apiFetch<{ trainingsCopied: number }>('/trainings/weeks/copy', {
        method: 'POST',
        body: JSON.stringify({ from_week: fromWeek, to_weeks: targetWeeks, group_id: groupId ?? undefined, copy_times_location: copyTimesLocation, copy_notes: copyNotes }),
      })
      setDone(res.trainingsCopied)
      setTimeout(() => navigate('/planning'), 1200)
    } finally {
      setSaving(false)
    }
  }

  const restDays = 7 - trainings.length

  return (
    <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
      <div className="flex w-[520px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
        <h1 className="font-heading text-[22px] font-bold">Week kopiëren</h1>
        <p className="text-sm text-muted-2">Alle trainingen van deze week komen als concept in de gekozen week(en). Daarna publiceer jij.</p>

        <div className="rounded-xl bg-bg px-3.5 py-3">
          <p className="text-xs font-semibold text-muted">VAN</p>
          <p className="font-semibold">{weekLabel(mondayOfIsoWeek(fromWeek))}</p>
          <p className="mt-1 text-xs text-muted">
            {trainings.length} trainingen{restDays > 0 ? ` + ${restDays} rustdagen` : ''} —{' '}
            {trainings.map((t) => t.title).join(', ') || 'geen trainingen in deze week'}
          </p>
        </div>

        <p className="text-xs font-bold uppercase tracking-wide text-muted">Naar welke weken?</p>
        <div className="flex flex-wrap gap-1.5">
          {targetOptions.map((week) => (
            <button
              key={week}
              type="button"
              onClick={() => toggleWeek(week)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${targetWeeks.includes(week) ? 'bg-ink text-white' : 'bg-chip text-ink'}`}
            >
              Week {week.split('-W')[1]}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-line px-3.5 py-2">
          <p className="py-1.5 text-xs font-bold uppercase tracking-wide text-muted">Wat neem je mee?</p>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-sm">Oefeningen en doelen</span>
            <input type="checkbox" checked disabled className="h-5 w-5 accent-ink opacity-50" />
          </div>
          <label className="flex items-center justify-between py-1.5">
            <span className="text-sm">Tijden en locatie</span>
            <input type="checkbox" checked={copyTimesLocation} onChange={(e) => setCopyTimesLocation(e.target.checked)} className="h-5 w-5 accent-ink" />
          </label>
          <label className="flex items-center justify-between py-1.5">
            <span className="text-sm">Opmerkingen voor atleten</span>
            <input type="checkbox" checked={copyNotes} onChange={(e) => setCopyNotes(e.target.checked)} className="h-5 w-5 accent-ink" />
          </label>
        </div>

        {done !== null && <p className="text-sm font-semibold text-success">{done} trainingen gekopieerd.</p>}

        <div className="mt-1 flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => navigate(-1)}>
            Annuleren
          </Button>
          <Button variant="primary" className="flex-1" disabled={saving || targetWeeks.length === 0} onClick={copy}>
            Kopiëren naar {targetWeeks.length} {targetWeeks.length === 1 ? 'week' : 'weken'}
          </Button>
        </div>
      </div>
    </div>
  )
}
