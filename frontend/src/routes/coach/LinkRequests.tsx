import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface Request {
  id: number
  athleteId: number
  athleteName: string
  discipline: string | null
}
interface Group {
  id: number
  name: string
}

// Figma 3.9 "Koppelverzoeken" (node 12:727).
export function LinkRequests() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<Request[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [accepted, setAccepted] = useState<Record<number, number | 'none'>>({})

  useEffect(() => {
    apiFetch<{ requests: Request[] }>('/links/requests').then((res) => setRequests(res.requests))
    apiFetch<{ groups: Group[] }>('/groups').then((res) => setGroups(res.groups))
  }, [])

  async function accept(requestId: number, groupId: number | null) {
    await apiFetch(`/links/${requestId}/accept`, { method: 'POST', body: JSON.stringify({ group_id: groupId }) })
    setAccepted((prev) => ({ ...prev, [requestId]: groupId ?? 'none' }))
  }

  async function decline(requestId: number) {
    await apiFetch(`/links/${requestId}/decline`, { method: 'POST' })
    setRequests((prev) => prev.filter((r) => r.id !== requestId))
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Koppelverzoeken" subtitle={`${requests.length} nieuw`} onBack={() => navigate(-1)} />

      <div className="mt-4 flex flex-col gap-3">
        {requests.map((r) => (
          <div
            key={r.id}
            className={`rounded-lg border bg-card p-4 ${accepted[r.id] ? 'border-success' : 'border-line'}`}
          >
            <div className="flex items-center gap-3">
              <Avatar name={r.athleteName} />
              <div>
                <p className="font-semibold">{r.athleteName}</p>
                {r.discipline && <p className="text-xs text-muted">{r.discipline}</p>}
              </div>
            </div>

            {accepted[r.id] ? (
              <p className="mt-3 text-sm font-semibold text-success">Geaccepteerd</p>
            ) : (
              <div className="mt-3 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => decline(r.id)}>
                  Afwijzen
                </Button>
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => accept(r.id, groups[0]?.id ?? null)}
                >
                  Accepteren
                </Button>
              </div>
            )}
          </div>
        ))}

        {requests.length === 0 && <p className="text-sm text-muted">Geen nieuwe koppelverzoeken.</p>}
      </div>
    </div>
  )
}
