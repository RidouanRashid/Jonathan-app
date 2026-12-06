import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface Group {
  id: number
  name: string
  memberCount: number
}

const QUICK_PICKS = ['Training gaat niet door', 'Andere tijd', 'Neem … mee']

// 8.22 "Bericht aan groep" (node 203:2665): Figma toont dit als modaal venster over 8.21
// (Chat) heen; hier als eigen pagina op dezelfde /bericht-aan-groep-route, zoals elk ander
// modaal scherm in deze retrofit, gecentreerde kaart zonder zijbalk. Figma's extra
// "Individueel"/"Iedereen"-chips zijn niet gebouwd: `POST /groups/:id/messages` kan alleen
// naar een bestaande groep faniout'en, er is geen "stuur naar één losse atleet" of "stuur
// naar al mijn atleten"-endpoint. Figma's "Als belangrijk markeren"-schakelaar is ook niet
// gebouwd: er bestaat geen `is_important`-kolom op `messages`, dus niets om op te slaan.
export function GroupMessageDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [groups, setGroups] = useState<Group[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    apiFetch<{ groups: Group[] }>('/groups').then((res) => {
      setGroups(res.groups)
      setSelected(res.groups[0]?.id ?? null)
    })
  }, [])

  const activeGroup = groups.find((g) => g.id === selected)

  async function send() {
    if (!selected || !body.trim()) return
    setSending(true)
    try {
      await apiFetch(`/groups/${selected}/messages`, { method: 'POST', body: JSON.stringify({ body }) })
      setSent(true)
      setTimeout(() => navigate('/chats'), 1200)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
      <div className="flex w-[540px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
        <h1 className="font-heading text-[22px] font-bold">Bericht aan groep</h1>

        <p className="text-xs font-bold uppercase tracking-wide text-muted">Aan</p>
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelected(g.id)}
              className={`rounded-full px-3 py-[7px] text-xs font-semibold ${selected === g.id ? 'bg-ink text-white' : 'bg-chip text-ink'}`}
            >
              {g.name} · {g.memberCount}
            </button>
          ))}
        </div>

        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-muted">Snel kiezen</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_PICKS.map((pick) => (
            <button key={pick} type="button" onClick={() => setBody(pick)} className="rounded-full bg-subtle px-3 py-1.5 text-xs">
              {pick}
            </button>
          ))}
        </div>

        <label className="mt-1 flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-muted-2">Bericht</span>
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Morgen verzamelen bij de kantine, de baan is bevroren."
            className="h-12 rounded-xl border-[1.5px] border-ink bg-white px-3.5 text-[15px]"
          />
        </label>

        <p className="text-xs text-muted">Elke atleet krijgt het bericht in zijn eigen chat met jou. Antwoorden komen alleen bij jou binnen.</p>

        {sent && <p className="text-sm font-semibold text-success">Verzonden.</p>}

        <div className="mt-1 flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => navigate(-1)}>
            Annuleren
          </Button>
          <Button variant="primary" className="flex-1" disabled={!activeGroup || !body.trim() || sending || sent} onClick={send}>
            {sent ? 'Verzonden' : `Versturen naar ${activeGroup?.memberCount ?? 0} atleten`}
          </Button>
        </div>
      </div>
    </div>
  )
}
