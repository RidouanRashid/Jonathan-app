import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag, type TagVariant } from '../../components/Tag'
import { apiFetch } from '../../lib/api'

interface Completion {
  id: number
  status: 'gedaan' | 'deels' | 'gestopt' | 'niet_gedaan' | 'afgemeld' | 'niet_ingevuld'
  perceivedEffort: number | null
  note: string | null
  athleteId: number
  athleteName: string
  trainingTitle: string
  trainingDate: string
  hasComplaint: boolean
}
interface Detail {
  id: number
  status: string
  perceivedEffort: number | null
  note: string | null
  athleteId: number
  athleteName: string
  trainingTitle: string
  trainingDate: string
  results: Array<{ blockTitle: string; exerciseName: string; volume: string | null; intensity: string | null; rest: string | null; resultValue: string | null }>
}

const STATUS_LABEL: Record<Completion['status'], string> = {
  gedaan: 'Gedaan',
  deels: 'Deels',
  gestopt: 'Gestopt',
  niet_gedaan: 'Niet gedaan',
  afgemeld: 'Afgemeld',
  niet_ingevuld: 'Niet ingevuld',
}
const STATUS_VARIANT: Record<Completion['status'], TagVariant> = {
  gedaan: 'success',
  deels: 'accent',
  gestopt: 'accent',
  niet_gedaan: 'accent',
  afgemeld: 'neutral',
  niet_ingevuld: 'neutral',
}
const FILTERS: Array<[string, string]> = [
  ['alles', 'Alles'],
  ['ongelezen', 'Ongelezen'],
  ['klachten', 'Klachten'],
  ['niet_ingevuld', 'Niet ingevuld'],
]

// 8.18 "Afrondingen" (node 203:2089): laptop/web legt de lijst als paneel links + een
// detailpaneel rechts neer i.p.v. ernaartoe te navigeren — hergebruikt dezelfde
// /completions(/:id)-data als Completions.tsx/CompletionDetail.tsx.
export function AfrondingenDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [filter, setFilter] = useState('alles')
  const [completions, setCompletions] = useState<Completion[]>([])
  const [selected, setSelected] = useState<Completion | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [sentThumbsUp, setSentThumbsUp] = useState(false)

  useEffect(() => {
    apiFetch<{ completions: Completion[] }>(`/completions?filter=${filter}`).then((res) => {
      setCompletions(res.completions)
      if (res.completions.length > 0 && selected === null) setSelected(res.completions[0])
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  useEffect(() => {
    setSentThumbsUp(false)
    if (selected === null) {
      setDetail(null)
      return
    }
    apiFetch<Detail>(`/completions/${selected.id}`).then(setDetail)
  }, [selected])

  const groups: Array<{ key: string; label: string; rows: Completion[] }> = []
  for (const c of completions) {
    const key = `${c.trainingDate}-${c.trainingTitle}`
    let group = groups.find((g) => g.key === key)
    if (!group) {
      group = { key, label: `${new Date(c.trainingDate).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })} · ${c.trainingTitle}`, rows: [] }
      groups.push(group)
    }
    group.rows.push(c)
  }

  const blocks = detail ? Array.from(new Set(detail.results.map((r) => r.blockTitle))) : []

  async function thumbsUp() {
    if (!selected) return
    const chat = await apiFetch<{ chatId: number }>(`/chats/with/${selected.athleteId}`)
    await apiFetch(`/chats/${chat.chatId}/messages`, { method: 'POST', body: JSON.stringify({ body: '👍 Goed gedaan' }) })
    setSentThumbsUp(true)
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">Wat atleten hebben ingevuld</p>
          <h1 className="font-heading text-[28px] font-bold">Afrondingen</h1>
        </div>
        <Button variant="outline" onClick={() => navigate('/presentie')}>
          Presentie
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3 py-[7px] text-xs font-semibold ${filter === key ? 'bg-ink text-white' : 'bg-chip text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex w-[440px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          {groups.map((group) => (
            <div key={group.key}>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{group.label}</p>
              <div className="mt-1 flex flex-col">
                {group.rows.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelected(c)}
                      className={`flex items-center gap-2.5 border-t py-[11px] text-left first:border-t-0 ${
                        selected?.id === c.id ? 'border-transparent rounded-[10px] bg-accent-soft px-2.5 -mx-2.5' : 'border-divider'
                      }`}
                    >
                      <span className="flex-1">
                        <span className="block text-sm font-semibold">{c.athleteName}</span>
                        <span className="block text-xs text-muted">
                          {c.status === 'niet_ingevuld'
                            ? 'Nog niet ingevuld'
                            : [c.perceivedEffort !== null ? `Zwaarte ${c.perceivedEffort}` : null, c.hasComplaint ? '1 opmerking' : null]
                                .filter(Boolean)
                                .join(' · ')}
                        </span>
                      </span>
                      <Tag label={c.hasComplaint ? 'Klacht' : STATUS_LABEL[c.status]} variant={c.hasComplaint ? 'accent' : STATUS_VARIANT[c.status]} />
                    </button>
                  ))}
              </div>
            </div>
          ))}
          {groups.length === 0 && <p className="text-sm text-muted">Niets gevonden voor dit filter.</p>}
        </div>

        {selected && detail && (
          <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
            <p className="font-heading text-base font-bold">
              {detail.athleteName} · {detail.trainingTitle}
            </p>
            <div className="flex gap-3 font-bold">
              <div className="flex-1 rounded-[14px] border border-line px-4 py-3.5">
                <p className="text-xs font-normal text-muted">Status</p>
                <p className="font-heading text-2xl">{STATUS_LABEL[selected.status]}</p>
              </div>
              <div className="flex-1 rounded-[14px] border border-line px-4 py-3.5">
                <p className="text-xs font-normal text-muted">Zwaarte</p>
                <p className="font-heading text-2xl">{detail.perceivedEffort ?? '–'} / 10</p>
              </div>
              <div className="flex-1 rounded-[14px] border border-line px-4 py-3.5">
                <p className="text-xs font-normal text-muted">Klacht</p>
                <p className="font-heading text-2xl">{selected.hasComplaint ? 'Ja' : 'Geen'}</p>
              </div>
            </div>

            {blocks.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Resultaten</p>
                {blocks.map((block) => (
                  <div key={block} className="overflow-hidden rounded-[10px] border border-line">
                    <div className="flex items-center gap-2 bg-subtle px-3 py-1.5 text-xs font-semibold text-muted">{block}</div>
                    {detail.results
                      .filter((r) => r.blockTitle === block)
                      .map((r, i) => (
                        <div key={i} className="flex items-center gap-2 border-t border-divider px-3 py-[7px] text-[13px] first:border-t-0">
                          <span className="flex-1 font-semibold">{r.exerciseName}</span>
                          <span className="w-14 text-right text-muted">{r.volume}</span>
                          <span className="w-[72px] text-right font-bold">{r.intensity}</span>
                          <span className="w-[120px] text-right font-bold text-success">{r.resultValue ?? '–'}</span>
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            )}

            {detail.note && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Opmerking</p>
                <div className="mt-1 rounded-xl border border-line bg-bg px-3 py-2.5 text-[13px] text-muted-2">&ldquo;{detail.note}&rdquo;</div>
              </div>
            )}

            <div className="flex gap-2.5">
              <Button
                variant="primary"
                onClick={async () => {
                  const chat = await apiFetch<{ chatId: number }>(`/chats/with/${selected.athleteId}`)
                  navigate(`/chat/${chat.chatId}`)
                }}
              >
                Reageren in chat
              </Button>
              <Button variant="outline" onClick={thumbsUp} disabled={sentThumbsUp}>
                {sentThumbsUp ? 'Verstuurd ✓' : '👍 Duim omhoog'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
