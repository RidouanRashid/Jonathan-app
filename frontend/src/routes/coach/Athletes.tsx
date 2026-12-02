import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'
import { CoachLayout } from './CoachLayout'
import { AtletenDesktop } from './AtletenDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface Athlete {
  id: number
  name: string
  discipline: string | null
  hasNewComplaint: boolean
}
interface GroupedAthletes {
  groupId: number | null
  groupName: string
  athletes: Athlete[]
}

// Figma 3.7 "Atleten" (node 159:1133).
export function Athletes() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { user } = useAuth()
  const [groups, setGroups] = useState<GroupedAthletes[]>([])
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    apiFetch<{ groups: GroupedAthletes[] }>('/athletes').then((res) => setGroups(res.groups))
    apiFetch<{ requests: unknown[] }>('/links/requests').then((res) => setPendingCount(res.requests.length))
  }, [])

  const total = groups.reduce((sum, g) => sum + g.athletes.length, 0)

  if (isDesktop) {
    return (
      <CoachLayout>
        <AtletenDesktop navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <CoachLayout>
      <div className="px-6 pt-12 text-ink">
        <p className="text-sm text-muted">
          {total} atleten · {groups.length} groepen
        </p>
        <h1 className="font-heading text-2xl font-bold">Atleten</h1>

        <button
          type="button"
          onClick={() => navigate('/profiel')}
          className="mt-4 flex w-full items-center gap-3 rounded-lg bg-card p-3 text-left"
        >
          <Avatar name={user?.name ?? '?'} />
          <span>
            <span className="block font-semibold">Mijn profiel</span>
            <span className="block text-xs text-muted">Profiel, coachcode en instellingen</span>
          </span>
        </button>

        {pendingCount > 0 && (
          <button
            type="button"
            onClick={() => navigate('/koppelverzoeken')}
            className="mt-2 block text-sm font-semibold text-accent"
          >
            {pendingCount} nieuwe koppelverzoeken
          </button>
        )}

        <div className="mt-6 flex flex-col gap-6">
          {groups.map((group) => (
            <section key={group.groupId ?? 'individueel'}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-muted">
                  {group.groupName.toUpperCase()} · {group.athletes.length}
                </p>
                {group.groupId !== null && (
                  <button
                    type="button"
                    onClick={() => navigate(`/groep/${group.groupId}/beheren`)}
                    className="text-xs font-semibold text-accent"
                  >
                    Beheren
                  </button>
                )}
              </div>
              <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
                {group.athletes.map((athlete) => (
                  <button
                    key={athlete.id}
                    type="button"
                    onClick={() => navigate(`/atleet/${athlete.id}`)}
                    className="flex w-full items-center justify-between p-3 text-left"
                  >
                    <span>
                      <span className="block font-semibold">{athlete.name}</span>
                      {athlete.discipline && <span className="block text-xs text-muted">{athlete.discipline}</span>}
                    </span>
                    {athlete.hasNewComplaint && <Tag label="Klacht" variant="accent" />}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </CoachLayout>
  )
}
