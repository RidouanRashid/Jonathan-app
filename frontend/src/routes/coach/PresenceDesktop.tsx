import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface AthleteRow {
  athleteId: number
  athleteName: string
  counts: Record<string, number>
  percentage: number | null
}
interface Group {
  id: number
  name: string
  memberCount: number
}

const COLUMNS: Array<{ key: string; label: string }> = [
  { key: 'gedaan', label: 'Gedaan' },
  { key: 'deels', label: 'Deels' },
  { key: 'gestopt', label: 'Gestopt' },
  { key: 'niet_gedaan', label: 'Niet gedaan' },
  { key: 'afgemeld', label: 'Afgemeld' },
  { key: 'niet_ingevuld', label: 'Niet ingevuld' },
]

function monthLabel() {
  return new Date().toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })
}

// 8.20 Presentie (node 203:2386): groepchips + tabel i.p.v. mobiel's lijst-met-staafjes.
// Groepfilter is nieuw (bestond nergens, ook niet op mobiel): `PresenceController` kreeg een
// `group_id`-query-param (0 = "Individueel", atleten in geen enkele groep), laag risico want
// puur additief — zonder filter blijft het bestaande "alle atleten"-gedrag exact gelijk.
// Figma's "Aanwezig"-kolom gebruikt letterlijk "+ gestopt" in de formule-tekst, maar
// CLAUDE.md's canonieke presentie-formule (gedaan + deels) ÷ (gepland − afgemeld) — zonder
// gestopt — blijft hier gehandhaafd, alleen de kolomnaam is "Aanwezig" i.p.v. "Presentie %"
// om Figma's label te volgen. "Niet gedaan" is, anders dan in Figma's mockup, wél een eigen
// kolom: dat is een echte, bestaande status (zie Afronden.tsx) die anders zou verdwijnen.
export function PresenceDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [period, setPeriod] = useState<'week' | 'maand'>('maand')
  const [groups, setGroups] = useState<Group[]>([])
  const [groupId, setGroupId] = useState<number | null>(null)
  const [athletes, setAthletes] = useState<AthleteRow[]>([])

  useEffect(() => {
    apiFetch<{ groups: Group[] }>('/groups').then((res) => setGroups(res.groups))
  }, [])

  useEffect(() => {
    const qs = new URLSearchParams({ period })
    if (groupId !== null) qs.set('group_id', String(groupId))
    apiFetch<{ athletes: AthleteRow[] }>(`/presence?${qs}`).then((res) => setAthletes(res.athletes))
  }, [period, groupId])

  const totals = COLUMNS.reduce<Record<string, number>>((acc, c) => {
    acc[c.key] = athletes.reduce((sum, a) => sum + (a.counts[c.key] ?? 0), 0)
    return acc
  }, {})
  const totalPlanned = Object.values(totals).reduce((a, b) => a + b, 0)
  const withPct = athletes.filter((a) => a.percentage !== null)
  const totalPct = withPct.length > 0 ? Math.round(withPct.reduce((s, a) => s + (a.percentage ?? 0), 0) / withPct.length) : null

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2 capitalize">{monthLabel()}</p>
          <h1 className="font-heading text-[28px] font-bold">Presentie</h1>
        </div>
        <div className="flex overflow-hidden rounded-xl border border-line">
          {(['week', 'maand'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 text-sm font-semibold capitalize ${period === p ? 'bg-ink text-white' : 'bg-white'}`}
            >
              {p}
            </button>
          ))}
        </div>
        <Button variant="outline" onClick={() => window.open(`/api/presence/export.csv?period=${period}${groupId !== null ? `&group_id=${groupId}` : ''}`, '_blank')}>
          Exporteren (CSV)
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Chip label="Alle atleten" selected={groupId === null} onClick={() => setGroupId(null)} />
        {groups.map((g) => (
          <Chip key={g.id} label={g.name} selected={groupId === g.id} onClick={() => setGroupId(g.id)} />
        ))}
        <Chip label="Individueel" selected={groupId === 0} onClick={() => setGroupId(0)} />
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
        <div className="flex items-center gap-2.5 bg-bg px-2 py-3 text-xs font-bold text-muted">
          <span className="flex-1">Atleet</span>
          <span className="w-[110px]">Gepland</span>
          {COLUMNS.map((c) => (
            <span key={c.key} className="w-[110px]">
              {c.label}
            </span>
          ))}
          <span className="w-[110px]">Aanwezig</span>
        </div>
        {athletes.map((a) => {
          const planned = Object.values(a.counts).reduce((s, n) => s + n, 0)
          return (
            <button
              key={a.athleteId}
              type="button"
              onClick={() => navigate(`/atleet/${a.athleteId}`)}
              className="flex w-full items-center gap-2.5 border-t border-divider px-2 py-3 text-left"
            >
              <span className="flex-1 text-sm font-semibold">{a.athleteName}</span>
              <span className="w-[110px] text-sm font-semibold">{planned}</span>
              {COLUMNS.map((c) => (
                <span key={c.key} className="w-[110px] text-sm font-semibold">
                  {a.counts[c.key] ?? 0}
                </span>
              ))}
              <span className={`w-[110px] text-sm font-bold ${a.percentage !== null && a.percentage < 75 ? 'text-accent' : ''}`}>{a.percentage ?? '–'}%</span>
            </button>
          )
        })}
        {athletes.length > 0 && (
          <div className="flex items-center gap-2.5 border-t border-divider px-2 py-3 text-sm font-bold">
            <span className="flex-1">Totaal</span>
            <span className="w-[110px]">{totalPlanned}</span>
            {COLUMNS.map((c) => (
              <span key={c.key} className="w-[110px]">
                {totals[c.key]}
              </span>
            ))}
            <span className="w-[110px]">{totalPct ?? '–'}%</span>
          </div>
        )}
        <div className="mt-3 rounded-xl border border-line bg-bg px-3 py-2.5 text-[13px] text-muted-2">
          Aanwezig = (gedaan + deels) ÷ (gepland − afgemeld). Niet ingevuld telt apart en niet als afwezig.
        </div>
      </div>
    </div>
  )
}
