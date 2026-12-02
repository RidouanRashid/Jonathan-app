import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'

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
interface LinkRequest {
  id: number
  athleteId: number
  athleteName: string
  discipline: string | null
}
interface Profile {
  id: number
  name: string
  discipline: string | null
  parentEmail: string | null
  parentConsentAt: string | null
  healthDataConsentAt: string | null
  groupName: string | null
  otherCoach: { name: string; disciplines: string | null } | null
  linkedSince: string | null
  complaintsCount: number
  presencePercentage: number | null
  prs: Array<{ exerciseName: string; value: string; achievedAt: string | null }>
  recentTrainings: Array<{ completionId: number; title: string; date: string; status: string; perceivedEffort: number | null }>
}

// 8.23 "Atleten & groepen" (node 203:2819): laptop/web legt de lijst (incl. koppelverzoeken
// inline) als paneel links neer, met een profielpaneel + een gegevenspaneel ernaast voor de
// geselecteerde atleet i.p.v. ernaartoe te navigeren — hergebruikt dezelfde /athletes,
// /athletes/:id en /links/requests-data als Athletes.tsx/AthleteProfile.tsx/LinkRequests.tsx.
export function AtletenDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [groups, setGroups] = useState<GroupedAthletes[]>([])
  const [requests, setRequests] = useState<LinkRequest[]>([])
  const [coachGroups, setCoachGroups] = useState<Array<{ id: number; name: string }>>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    apiFetch<{ groups: GroupedAthletes[] }>('/athletes').then((res) => {
      setGroups(res.groups)
      const first = res.groups.flatMap((g) => g.athletes)[0]
      if (first && selectedId === null) setSelectedId(first.id)
    })
    apiFetch<{ requests: LinkRequest[] }>('/links/requests').then((res) => setRequests(res.requests))
    apiFetch<{ groups: Array<{ id: number; name: string }> }>('/groups').then((res) => setCoachGroups(res.groups))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (selectedId === null) {
      setProfile(null)
      return
    }
    apiFetch<Profile>(`/athletes/${selectedId}`).then(setProfile)
  }, [selectedId])

  async function acceptRequest(requestId: number) {
    await apiFetch(`/links/${requestId}/accept`, { method: 'POST', body: JSON.stringify({ group_id: coachGroups[0]?.id ?? null }) })
    setRequests((prev) => prev.filter((r) => r.id !== requestId))
    apiFetch<{ groups: GroupedAthletes[] }>('/athletes').then((res) => setGroups(res.groups))
  }
  async function declineRequest(requestId: number) {
    await apiFetch(`/links/${requestId}/decline`, { method: 'POST' })
    setRequests((prev) => prev.filter((r) => r.id !== requestId))
  }

  const totalAthletes = groups.reduce((sum, g) => sum + g.athletes.length, 0)
  const primaryPr = profile?.prs.find((p) => p.exerciseName === profile.discipline) ?? null

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">
            {totalAthletes} atleten · {groups.length} groepen
          </p>
          <h1 className="font-heading text-[28px] font-bold">Atleten &amp; groepen</h1>
        </div>
        {groups[0]?.groupId !== null && groups[0] && (
          <Button variant="outline" onClick={() => navigate(`/groep/${groups[0].groupId}/beheren`)}>
            Groep beheren
          </Button>
        )}
        <Button variant="primary" onClick={() => navigate(`/groep/${groups[0]?.groupId ?? 'nieuw'}/uitnodigen`)}>
          Uitnodigen
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex w-[420px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          {requests.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Koppelverzoeken ({requests.length})</p>
              {requests.map((r) => (
                <div key={r.id} className="flex items-center gap-2 py-2">
                  <Avatar name={r.athleteName} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{r.athleteName}</span>
                    <span className="block text-xs text-muted">Wil koppelen</span>
                  </span>
                  <Button variant="outline" onClick={() => declineRequest(r.id)}>
                    Weigeren
                  </Button>
                  <Button variant="primary" onClick={() => acceptRequest(r.id)}>
                    Accepteren
                  </Button>
                </div>
              ))}
            </div>
          )}

          {groups.map((group) => (
            <div key={group.groupId ?? 'individueel'}>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{group.groupName}</p>
              <div className="mt-1 flex flex-col">
                {group.athletes.map((athlete) => (
                  <button
                    key={athlete.id}
                    type="button"
                    onClick={() => setSelectedId(athlete.id)}
                    className={`flex items-center gap-2.5 border-t py-[11px] text-left first:border-t-0 ${
                      selectedId === athlete.id ? 'border-transparent rounded-[10px] bg-accent-soft px-2.5 -mx-2.5' : 'border-divider'
                    }`}
                  >
                    <Avatar name={athlete.name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{athlete.name}</span>
                      {athlete.discipline && <span className="block truncate text-xs text-muted">{athlete.discipline}</span>}
                    </span>
                    {athlete.hasNewComplaint && <Tag label="Klacht" variant="accent" />}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {profile && (
          <>
            <div className="flex min-w-0 flex-1 flex-col gap-3.5 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
              <div className="flex items-center gap-3">
                <Avatar name={profile.name} size={56} />
                <div>
                  <p className="font-heading text-xl font-bold">{profile.name}</p>
                  <p className="text-xs text-muted">
                    {[profile.groupName, profile.discipline, profile.linkedSince ? `sinds ${new Date(profile.linkedSince).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>

              <div className="flex gap-3 font-bold">
                <button
                  type="button"
                  onClick={() => navigate('/presentie')}
                  className="flex-1 rounded-[14px] border border-line px-4 py-3.5 text-left"
                >
                  <p className="text-xs font-normal text-muted">Presentie nov</p>
                  <p className="font-heading text-2xl">{profile.presencePercentage ?? '—'}%</p>
                </button>
                {primaryPr && (
                  <div className="flex-1 rounded-[14px] border border-line px-4 py-3.5">
                    <p className="text-xs font-normal text-muted">PR {primaryPr.exerciseName}</p>
                    <p className="font-heading text-2xl">{primaryPr.value}</p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/afrondingen')}
                  className="flex-1 rounded-[14px] border border-line px-4 py-3.5 text-left"
                >
                  <p className="text-xs font-normal text-muted">Klachten</p>
                  <p className="font-heading text-2xl">{profile.complaintsCount}</p>
                </button>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Laatste trainingen</p>
                {profile.recentTrainings.map((t) => (
                  <button
                    key={t.completionId}
                    type="button"
                    onClick={() => t.status !== 'niet_ingevuld' && navigate(`/afronding/${t.completionId}`)}
                    className="flex w-full items-center gap-2.5 border-t border-divider py-[11px] text-left first:border-t-0"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{t.title}</span>
                      <span className="block text-xs text-muted">{new Date(t.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    </span>
                    <Tag label={t.status === 'niet_ingevuld' ? 'Niet ingevuld' : 'Gedaan'} variant={t.status === 'niet_ingevuld' ? 'neutral' : 'success'} />
                  </button>
                ))}
                {profile.recentTrainings.length === 0 && <p className="py-2 text-sm text-muted">Nog geen trainingen.</p>}
              </div>
            </div>

            <div className="flex w-[360px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
              <p className="font-heading text-base font-bold">Gegevens</p>
              {profile.parentEmail && (
                <div className="border-t border-divider py-[11px] first:border-t-0">
                  <p className="text-sm font-semibold">Ouder</p>
                  <p className="text-xs text-muted">{profile.parentEmail}</p>
                </div>
              )}
              <div className="border-t border-divider py-[11px] first:border-t-0">
                <p className="text-sm font-semibold">Toestemming klachtgegevens</p>
                <p className="text-xs text-muted">
                  {profile.healthDataConsentAt
                    ? `Gegeven · ${new Date(profile.healthDataConsentAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })}`
                    : 'Niet gegeven'}
                </p>
              </div>
              {profile.otherCoach && (
                <div className="border-t border-divider py-[11px]">
                  <p className="text-sm font-semibold">Andere coach</p>
                  <p className="text-xs text-muted">
                    {profile.otherCoach.name}
                    {profile.otherCoach.disciplines ? ` (${profile.otherCoach.disciplines})` : ''}
                  </p>
                </div>
              )}
              {profile.groupName && (
                <div className="border-t border-divider py-[11px]">
                  <p className="text-sm font-semibold">Groep</p>
                  <p className="text-xs text-muted">{profile.groupName}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
