import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface GroupDetail {
  id: number
  name: string
  reminderEnabled: boolean
  complaintNotifyEnabled: boolean
  members: Array<{ id: number; name: string; discipline: string | null }>
}

// Figma 3.10 "Groep beheren" (node 159:1253).
export function GroupManage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [group, setGroup] = useState<GroupDetail | null>(null)
  const [name, setName] = useState('')

  useEffect(() => {
    apiFetch<GroupDetail>(`/groups/${id}`).then((res) => {
      setGroup(res)
      setName(res.name)
    })
  }, [id])

  async function save() {
    if (!group) return
    await apiFetch(`/groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name,
        reminder_enabled: group.reminderEnabled,
        complaint_notify_enabled: group.complaintNotifyEnabled,
      }),
    })
    navigate(-1)
  }

  async function removeMember(athleteId: number) {
    await apiFetch(`/groups/${id}/members/${athleteId}`, { method: 'DELETE' })
    setGroup((g) => (g ? { ...g, members: g.members.filter((m) => m.id !== athleteId) } : g))
  }

  if (!group) return null

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title={group.name} subtitle={`${group.members.length} atleten`} onBack={() => navigate(-1)} />

      <div className="mt-4">
        <InputField label="Naam van de groep" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">ATLETEN IN DEZE GROEP</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          {group.members.map((m) => (
            <div key={m.id} className="flex items-center justify-between p-3">
              <span className="font-semibold">{m.name}</span>
              <button type="button" onClick={() => removeMember(m.id)} aria-label="Verwijderen" className="text-muted">
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => navigate(`/groep/${id}/uitnodigen`)}
          className="mt-2 block text-sm font-semibold text-accent"
        >
          + Atleet toevoegen
        </button>
      </section>

      <section className="mt-6 rounded-lg bg-card p-4">
        <p className="mb-2 text-xs font-semibold text-muted">STANDAARD VOOR DEZE GROEP</p>
        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm">Herinnering afronden</span>
            <span className="block text-xs text-muted">Om 21:00 als iemand nog niet heeft ingevuld</span>
          </span>
          <input
            type="checkbox"
            checked={group.reminderEnabled}
            onChange={(e) => setGroup({ ...group, reminderEnabled: e.target.checked })}
            className="h-5 w-5 accent-ink"
          />
        </label>
        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm">Melding bij klacht</span>
            <span className="block text-xs text-muted">Direct een pushmelding</span>
          </span>
          <input
            type="checkbox"
            checked={group.complaintNotifyEnabled}
            onChange={(e) => setGroup({ ...group, complaintNotifyEnabled: e.target.checked })}
            className="h-5 w-5 accent-ink"
          />
        </label>
      </section>

      <Button variant="primary" className="mt-6 w-full" onClick={save}>
        Opslaan
      </Button>
    </div>
  )
}
