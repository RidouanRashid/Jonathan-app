import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { InputField } from '../../components/InputField'
import { Chip } from '../../components/Chip'
import { Tag } from '../../components/Tag'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { InviteCoachDialog } from './InviteCoachDialog'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { FindCoachDesktop } from './FindCoachDesktop'

interface Coach {
  id: number
  name: string
  clubName: string | null
  disciplines: string[]
  athleteCount: number
  linkStatus: 'none' | 'pending' | 'accepted'
  linkId: number | null
}

const FILTERS = ['Sprint', 'Horden', 'Kracht & conditie', 'In de buurt']

// Figma 4.1 "Coach zoeken" (node 13:498), stap 2 van 2.
export function FindCoach() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<string | null>(null)
  const [coaches, setCoaches] = useState<Coach[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showCodeEntry, setShowCodeEntry] = useState(false)
  const [code, setCode] = useState('')
  const [showInvite, setShowInvite] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => {
      const params = new URLSearchParams()
      if (query) params.set('q', query)
      if (activeFilter && activeFilter !== 'In de buurt') params.set('discipline', activeFilter)

      apiFetch<{ coaches: Coach[] }>(`/coaches/search?${params.toString()}`)
        .then((res) => setCoaches(res.coaches))
        .catch(() => setCoaches([]))
    }, 200)

    return () => clearTimeout(timeout)
  }, [query, activeFilter])

  if (isDesktop) {
    return <FindCoachDesktop navigate={navigate} />
  }

  async function sendRequest(coachId: number) {
    setError(null)
    try {
      await apiFetch('/links/request', { method: 'POST', body: JSON.stringify({ coach_id: coachId }) })
      setCoaches((prev) => prev.map((c) => (c.id === coachId ? { ...c, linkStatus: 'pending' } : c)))
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    }
  }

  async function cancelRequest(coach: Coach) {
    if (coach.linkId === null) return
    await apiFetch(`/links/${coach.linkId}`, { method: 'DELETE' })
    setCoaches((prev) => prev.map((c) => (c.id === coach.id ? { ...c, linkStatus: 'none', linkId: null } : c)))
  }

  async function searchByCode() {
    setError(null)
    try {
      const coach = await apiFetch<Coach>(`/coaches/by-code/${encodeURIComponent(code)}`)
      setCoaches([coach])
      setShowCodeEntry(false)
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Coach niet gevonden.')
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Koppel aan je coach" subtitle="Account · stap 2 van 2" onBack={() => navigate(-1)} />

      <p className="mt-4 text-sm text-muted">Je coach krijgt een verzoek. Na acceptatie zie je je schema's.</p>

      <div className="mt-4">
        <InputField
          label=""
          placeholder="Zoek op naam of club"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          state="focus"
        />
        <p className="mt-1 text-xs text-muted">
          Coaches van jouw club staan bovenaan, daarna de beste naammatch.
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Chip
            key={filter}
            label={filter}
            selected={activeFilter === filter}
            onClick={() => setActiveFilter(activeFilter === filter ? null : filter)}
          />
        ))}
      </div>

      <p className="mt-4 text-sm text-muted">{coaches.length} coaches gevonden</p>

      {error && <p className="mt-2 text-sm text-accent">{error}</p>}

      <div className="mt-2 flex flex-col gap-3">
        {coaches.map((coach) => (
          <div key={coach.id} className="rounded-lg border border-line bg-card p-4">
            <div className="flex items-start gap-3">
              <Avatar name={coach.name} />
              <div className="flex-1">
                <p className="font-semibold text-ink">{coach.name}</p>
                <p className="text-xs text-muted">
                  {coach.clubName ?? 'Geen club'} · {coach.athleteCount} atleten
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {coach.disciplines.map((d) => (
                    <Tag key={d} label={d} variant="neutral" />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3">
              {coach.linkStatus === 'none' && (
                <Button variant="primary" onClick={() => sendRequest(coach.id)} className="w-full">
                  Koppelverzoek sturen
                </Button>
              )}
              {coach.linkStatus === 'pending' && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">⏱ Wacht op acceptatie</span>
                  <button type="button" onClick={() => cancelRequest(coach)} className="font-semibold text-accent">
                    Intrekken
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-line bg-card p-4">
        <button
          type="button"
          onClick={() => setShowCodeEntry((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <span>
            <span className="block font-semibold">🔑 Heb je een coachcode?</span>
            <span className="block text-xs text-muted">Ook coaches die niet zoekbaar zijn, vind je zo</span>
          </span>
          <span>{showCodeEntry ? '︿' : '﹀'}</span>
        </button>

        {showCodeEntry && (
          <div className="mt-3 flex gap-2">
            <div className="flex-1">
              <InputField label="" placeholder="Coachcode" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <Button variant="dark" onClick={searchByCode}>
              Zoek
            </Button>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        Coach niet gevonden?{' '}
        <button type="button" onClick={() => setShowInvite(true)} className="font-semibold text-accent">
          Nodig uit via link
        </button>
      </p>

      {showInvite && <InviteCoachDialog onClose={() => setShowInvite(false)} />}
    </div>
  )
}
