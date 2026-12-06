import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { GroupManageDesktop } from './GroupManageDesktop'
import { CoachLayout } from './CoachLayout'

interface GroupDetail {
  id: number
  name: string
  reminderEnabled: boolean
  complaintNotifyEnabled: boolean
  members: Array<{ id: number; name: string; discipline: string | null }>
}

const EMPTY_GROUP: GroupDetail = { id: 0, name: '', reminderEnabled: true, complaintNotifyEnabled: true, members: [] }

// Figma 3.10 "Groep beheren" (node 159:1253). Geen los Figma-scherm voor "nieuwe groep"
// gevonden — hergebruikt dit scherm voor aanmaken (geen :id, zie /groep/nieuw), net als
// TrainingEditor /training/nieuw vs /training/:id/bewerken.
export function GroupManage() {
  const { id } = useParams()
  const isNew = id === undefined
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [group, setGroup] = useState<GroupDetail | null>(isNew ? EMPTY_GROUP : null)
  const [name, setName] = useState('')

  useEffect(() => {
    if (isNew) return
    apiFetch<GroupDetail>(`/groups/${id}`).then((res) => {
      setGroup(res)
      setName(res.name)
    })
  }, [id])

  async function save() {
    if (!group || name.trim() === '') return
    if (isNew) {
      const res = await apiFetch<{ id: number }>('/groups', { method: 'POST', body: JSON.stringify({ name: name.trim() }) })
      navigate(`/groep/${res.id}/uitnodigen`)
      return
    }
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

  if (isDesktop) {
    if (isNew) {
      return (
        <CoachLayout>
          <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
            <div className="flex w-[420px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
              <h1 className="font-heading text-[22px] font-bold">Nieuwe groep</h1>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-muted-2">Naam van de groep</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Bijv. Sprintgroep"
                  className="h-12 rounded-xl border border-line bg-white px-3.5 text-[15px]"
                />
              </label>
              <Button variant="primary" disabled={name.trim() === ''} onClick={save}>
                Groep aanmaken
              </Button>
            </div>
          </div>
        </CoachLayout>
      )
    }
    return (
      <CoachLayout>
        <GroupManageDesktop
          id={id!}
          group={group}
          navigate={navigate}
          onSaved={async (fields) => {
            await apiFetch(`/groups/${id}`, {
              method: 'PUT',
              body: JSON.stringify({
                name: fields.name,
                reminder_enabled: fields.reminderEnabled,
                complaint_notify_enabled: fields.complaintNotifyEnabled,
              }),
            })
          }}
        />
      </CoachLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title={isNew ? 'Nieuwe groep' : group.name} subtitle={isNew ? undefined : `${group.members.length} atleten`} onBack={() => navigate(-1)} />

      <div className="mt-4">
        <InputField label="Naam van de groep" value={name} onChange={(e) => setName(e.target.value)} placeholder="Bijv. Sprintgroep" />
      </div>

      {!isNew && (
        <>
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
        </>
      )}

      <Button variant="primary" className="mt-6 w-full" disabled={name.trim() === ''} onClick={save}>
        {isNew ? 'Groep aanmaken' : 'Opslaan'}
      </Button>
    </div>
  )
}
