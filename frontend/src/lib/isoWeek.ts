// ISO-8601 weeknummers (ma-zo), zoals Figma's "Week 49 · 1-7 december" gebruikt.
export function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

export function startOfIsoWeek(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay() || 7
  d.setDate(d.getDate() - day + 1)
  d.setHours(0, 0, 0, 0)
  return d
}

export function addWeeks(date: Date, weeks: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + weeks * 7)
  return d
}

export function weekLabel(date: Date): string {
  const monday = startOfIsoWeek(date)
  const sunday = addWeeks(monday, 1)
  sunday.setDate(sunday.getDate() - 1)
  const key = isoWeekKey(monday)
  const weekNum = key.split('-W')[1]
  const sameMonth = monday.getMonth() === sunday.getMonth()
  const fmt = (d: Date, withMonth: boolean) =>
    withMonth ? d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }) : d.getDate()
  return `Week ${Number(weekNum)} · ${fmt(monday, !sameMonth)}–${fmt(sunday, true)}`
}

export const DAY_NAMES = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo']

// Omgekeerde van isoWeekKey: "2026-W49" -> de maandag van die week. 4 januari ligt per
// ISO-8601 altijd in week 1, dus de maandag van week 1 + (week-1) weken geeft het antwoord.
export function mondayOfIsoWeek(weekKey: string): Date {
  const [yearStr, weekStr] = weekKey.split('-W')
  const jan4 = new Date(Number(yearStr), 0, 4)
  return addWeeks(startOfIsoWeek(jan4), Number(weekStr) - 1)
}

// "2026-11-29" in LOKALE tijd — nooit .toISOString() voor een datum-sleutel gebruiken:
// die converteert naar UTC en kan de dag terugschuiven (bv. in een tijdzone ten oosten
// van UTC, zoals Nederland, wordt lokale middernacht de vorige dag 23:00 UTC).
export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
