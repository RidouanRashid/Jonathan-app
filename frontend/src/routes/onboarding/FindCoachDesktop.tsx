import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Chip } from '../../components/Chip'
import { Tag } from '../../components/Tag'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'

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

// 9.3 "Coach zoeken" (node 204:2145): laptop/web legt "Code of link" en "Zoek op naam" als
// segment op 1 gecentreerde kaart neer i.p.v. mobiel's directe zoekveld + los
// code-uitklap-paneel. "Coach toevoegen" (9.22, node 206:3469 — dezelfde InviteCoachDialog
// als mobiele 4.15) is hier het "Niet gevonden?"-paneel, geen apart modaal venster.
export function FindCoachDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [tab, setTab] = useState<'code' | 'naam'>('code')
  const [code, setCode] = useState('')
  const [codeResult, setCodeResult] = useState<Coach | null>(null)
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<string | null>(null)
  const [coaches, setCoaches] = useState<Coach[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showInvite, setShowInvite] = useState(false)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (tab !== 'naam') return
    const timeout = setTimeout(() => {
      const params = new URLSearchParams()
      if (query) params.set('q', query)
      if (activeFilter && activeFilter !== 'In de buurt') params.set('discipline', activeFilter)
      apiFetch<{ coaches: Coach[] }>(`/coaches/search?${params.toString()}`)
        .then((res) => setCoaches(res.coaches))
        .catch(() => setCoaches([]))
    }, 200)
    return () => clearTimeout(timeout)
  }, [tab, query, activeFilter])

  useEffect(() => {
    if (showInvite) apiFetch<{ url: string }>('/athlete-invites/me').then((res) => setInviteUrl(res.url))
  }, [showInvite])

  async function searchByCode() {
    setError(null)
    try {
      const coach = await apiFetch<Coach>(`/coaches/by-code/${encodeURIComponent(code)}`)
      setCodeResult(coach)
    } catch (e) {
      setCodeResult(null)
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Coach niet gevonden.')
    }
  }

  async function sendRequest(coachId: number) {
    setError(null)
    try {
      await apiFetch('/links/request', { method: 'POST', body: JSON.stringify({ coach_id: coachId }) })
      setCoaches((prev) => prev.map((c) => (c.id === coachId ? { ...c, linkStatus: 'pending' } : c)))
      if (codeResult?.id === coachId) setCodeResult({ ...codeResult, linkStatus: 'pending' })
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    }
  }

  async function cancelRequest(coach: Coach) {
    if (coach.linkId === null) return
    await apiFetch(`/links/${coach.linkId}`, { method: 'DELETE' })
    setCoaches((prev) => prev.map((c) => (c.id === coach.id ? { ...c, linkStatus: 'none', linkId: null } : c)))
    if (codeResult?.id === coach.id) setCodeResult({ ...coach, linkStatus: 'none', linkId: null })
  }

  const fullLink = inviteUrl ? `coachatleet.app${inviteUrl}` : ''

  return (
    <div className="flex h-screen items-center justify-center bg-bg px-7 text-ink">
      <div className="flex w-[560px] flex-col gap-3.5 rounded-[20px] border border-line bg-card p-8">
        {!showInvite ? (
          <>
            <p className="text-[13px] font-semibold text-muted-2">Stap 3 van 4</p>
            <h1 className="font-heading text-3xl font-bold">Koppel met je coach</h1>

            <div className="flex gap-1 rounded-xl bg-chip p-1">
              <button type="button" onClick={() => setTab('code')} className={`h-9 flex-1 rounded-[9px] text-[13px] font-bold ${tab === 'code' ? 'bg-card text-ink' : 'text-muted-2'}`}>
                Code of link
              </button>
              <button type="button" onClick={() => setTab('naam')} className={`h-9 flex-1 rounded-[9px] text-[13px] font-bold ${tab === 'naam' ? 'bg-card text-ink' : 'text-muted-2'}`}>
                Zoek op naam
              </button>
            </div>

            {error && <p className="text-sm text-accent">{error}</p>}

            {tab === 'code' ? (
              <>
                <InputField label="Code van je coach" placeholder="SPR-4821" value={code} onChange={(e) => setCode(e.target.value)} state="focus" />
                <Button variant="outline" onClick={searchByCode} disabled={!code}>
                  Zoeken
                </Button>
                {codeResult && (
                  <div className="flex items-center gap-3 rounded-2xl bg-accent-soft px-3.5 py-3">
                    <Avatar name={codeResult.name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{codeResult.name}</span>
                      <span className="block text-xs text-muted">{codeResult.clubName ?? 'Geen club'}</span>
                    </span>
                    {codeResult.linkStatus === 'none' ? (
                      <Tag label="Gevonden" variant="success" />
                    ) : (
                      <Tag label="Verzonden" variant="neutral" />
                    )}
                  </div>
                )}
                {codeResult && codeResult.linkStatus === 'none' && (
                  <Button variant="primary" className="w-full" onClick={() => sendRequest(codeResult.id)}>
                    Koppelen
                  </Button>
                )}
                {codeResult && codeResult.linkStatus === 'pending' && (
                  <button type="button" onClick={() => cancelRequest(codeResult)} className="text-sm font-semibold text-accent">
                    Verzoek intrekken
                  </button>
                )}
                <div className="rounded-xl border border-line bg-bg px-3 py-2.5 text-[13px] text-muted-2">
                  Kwam je via een link van je coach? Dan is dit al ingevuld en word je direct gekoppeld.
                </div>
              </>
            ) : (
              <>
                <InputField label="" placeholder="Zoek op naam of club" value={query} onChange={(e) => setQuery(e.target.value)} state="focus" />
                <div className="flex flex-wrap gap-1.5">
                  {FILTERS.map((f) => (
                    <Chip key={f} label={f} selected={activeFilter === f} onClick={() => setActiveFilter(activeFilter === f ? null : f)} />
                  ))}
                </div>
                <div className="flex max-h-[280px] flex-col gap-2 overflow-y-auto">
                  {coaches.map((c) => (
                    <div key={c.id} className="rounded-xl border border-line px-3.5 py-3">
                      <div className="flex items-start gap-2.5">
                        <Avatar name={c.name} size={36} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">{c.name}</span>
                          <span className="block text-xs text-muted">
                            {c.clubName ?? 'Geen club'} · {c.athleteCount} atleten
                          </span>
                        </span>
                      </div>
                      <div className="mt-2">
                        {c.linkStatus === 'none' && (
                          <Button variant="primary" className="w-full" onClick={() => sendRequest(c.id)}>
                            Koppelverzoek sturen
                          </Button>
                        )}
                        {c.linkStatus === 'pending' && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted">⏱ Wacht op acceptatie</span>
                            <button type="button" onClick={() => cancelRequest(c)} className="font-semibold text-accent">
                              Intrekken
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {coaches.length === 0 && <p className="text-sm text-muted">Geen coaches gevonden.</p>}
                </div>
              </>
            )}

            <p className="flex items-center justify-between">
              <button type="button" onClick={() => setShowInvite(true)} className="text-[13px] font-bold text-accent">
                Coach niet gevonden? Nodig uit via link
              </button>
              <button type="button" onClick={() => navigate('/vandaag')} className="text-[13px] font-bold text-muted-2">
                Later doen ›
              </button>
            </p>
          </>
        ) : (
          <>
            <h1 className="font-heading text-2xl font-bold">Staat je coach er niet in?</h1>
            <p className="text-sm text-muted-2">Stuur hem een link. Zodra hij een account maakt, zijn jullie automatisch gekoppeld.</p>
            <div className="min-h-[60px] rounded-xl bg-subtle px-4 py-3.5">
              {inviteUrl && <p className="text-sm font-semibold">{fullLink}</p>}
            </div>
            <Button
              variant="primary"
              className="w-full"
              disabled={!inviteUrl}
              onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`https://${fullLink}`)}`, '_blank')}
            >
              Delen via WhatsApp
            </Button>
            <Button
              variant="outline"
              className="w-full"
              disabled={!inviteUrl}
              onClick={async () => {
                await navigator.clipboard.writeText(`https://${fullLink}`)
                setCopied(true)
              }}
            >
              {copied ? 'Gekopieerd!' : 'Kopieer link'}
            </Button>
            <button type="button" onClick={() => setShowInvite(false)} className="text-center text-sm text-muted">
              Terug
            </button>
          </>
        )}
      </div>
    </div>
  )
}
