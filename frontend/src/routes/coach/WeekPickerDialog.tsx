import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Button } from '../../components/Button'
import { isoWeekKey, startOfIsoWeek, addWeeks } from '../../lib/isoWeek'

// Figma 2.3 "Week kiezen" (node 133:907) — bottom sheet over Planning met een
// maandkalender; elke rij is een hele ISO-week, geen losse dagen.
export function WeekPickerDialog({ onClose, onSelect }: { onClose: () => void; onSelect: (weekStart: Date) => void }) {
  const today = new Date()
  const [viewMonth, setViewMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState<Date | null>(null)

  const firstOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1)
  const firstWeekStart = startOfIsoWeek(firstOfMonth)
  const weeks = Array.from({ length: 6 }, (_, i) => addWeeks(firstWeekStart, i))

  const monthLabel = viewMonth.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })
  const todayKey = isoWeekKey(today)

  return (
    <Dialog onClose={onClose}>
      <h2 className="font-heading text-xl font-bold text-ink">Ga naar week</h2>

      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}>
          ‹
        </button>
        <span className="font-semibold capitalize">{monthLabel}</span>
        <button type="button" onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}>
          ›
        </button>
      </div>

      <div className="mt-3 grid grid-cols-8 gap-1 text-center text-xs text-muted">
        <span>Wk</span>
        {['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      {weeks.map((weekStart) => {
        const key = isoWeekKey(weekStart)
        const isToday = key === todayKey
        const isSelected = selected !== null && isoWeekKey(selected) === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => setSelected(weekStart)}
            className={`mt-1 grid w-full grid-cols-8 gap-1 rounded py-1 text-center text-sm ${isSelected ? 'bg-ink text-white' : ''}`}
          >
            <span className="text-xs text-muted">{key.split('-W')[1]}</span>
            {Array.from({ length: 7 }, (_, i) => {
              const d = addWeeks(weekStart, 0)
              d.setDate(d.getDate() + i)
              const inMonth = d.getMonth() === viewMonth.getMonth()
              return (
                <span key={i} className={!inMonth ? 'text-muted/40' : isToday && !isSelected ? 'font-bold text-accent' : ''}>
                  {d.getDate()}
                </span>
              )
            })}
          </button>
        )
      })}

      <div className="mt-3 flex gap-4 text-xs text-muted">
        <span>● Vandaag</span>
        <span>■ Gekozen week</span>
      </div>

      <Button
        variant="primary"
        className="mt-4 w-full"
        disabled={!selected}
        onClick={() => selected && onSelect(selected)}
      >
        {selected ? `Naar week ${isoWeekKey(selected).split('-W')[1]}` : 'Kies een week'}
      </Button>
    </Dialog>
  )
}
