import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { GroupMessageDesktop } from './GroupMessageDesktop'

interface Group {
  id: number
  name: string
  memberCount: number
}

const QUICK_PICKS = ['Training gaat niet door', 'Andere tijd', 'Neem … mee']

// Figma 3.13 "Bericht aan groep" (node 185:1643). Geen echte groepschat: fan-out naar
// ieders eigen chat (zie ChatController::sendToGroup).
export function GroupMessage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [groups, setGroups] = useState<Group[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [body, setBody] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    apiFetch<{ groups: Group[] }>('/groups').then((res) => {
      setGroups(res.groups)
      setSelected(res.groups[0]?.id ?? null)
    })
  }, [])

  const activeGroup = groups.find((g) => g.id === selected)

  if (isDesktop) {
    return <GroupMessageDesktop navigate={navigate} />
  }

  async function send() {
    if (!selected || !body.trim()) return
    await apiFetch(`/groups/${selected}/messages`, { method: 'POST', body: JSON.stringify({ body }) })
    setSent(true)
    setTimeout(() => navigate('/chats'), 1200)
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Bericht aan groep" onBack={() => navigate(-1)} />

      <p className="mt-4 text-xs font-semibold text-muted">AAN</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {groups.map((g) => (
          <Chip key={g.id} label={`${g.name} · ${g.memberCount}`} selected={selected === g.id} onClick={() => setSelected(g.id)} />
        ))}
      </div>

      <p className="mt-4 text-xs font-semibold text-muted">SNEL KIEZEN</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {QUICK_PICKS.map((pick) => (
          <button key={pick} type="button" onClick={() => setBody(pick)} className="rounded-full bg-subtle px-3 py-1 text-xs">
            {pick}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <InputField label="Bericht" value={body} onChange={(e) => setBody(e.target.value)} />
      </div>

      <p className="mt-3 text-xs text-muted">
        Elke atleet krijgt het bericht in zijn eigen chat met jou. Antwoorden komen alleen bij jou binnen.
      </p>

      <Button variant="primary" className="mt-6 w-full" disabled={!activeGroup || sent} onClick={send}>
        {sent ? 'Verzonden' : `Versturen naar ${activeGroup?.memberCount ?? 0} atleten`}
      </Button>
    </div>
  )
}
