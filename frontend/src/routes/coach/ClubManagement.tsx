import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useAuth } from '../../lib/AuthContext'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { CoachLayout } from './CoachLayout'

interface ClubCoach {
  id: number
  name: string
  email: string
  disciplines: string[]
  athleteCount: number
  isClubAdmin: boolean
  registeredAt: string
}
interface ClubReport {
  id: number
  reporterName: string
  reportedName: string
  createdAt: string
}
interface ClubInfo {
  name: string
  trustPersonEmail: string | null
  inviteLink: { url: string; expiresAt: string } | null
  pending: ClubCoach[]
  approved: ClubCoach[]
  exerciseLibrary: { standardCount: number; clubCount: number }
  reports: ClubReport[]
}

// Figma 8.28 "Clubbeheer – coaches" (`253:2858`) / 1.12 (zie WachtenOpGoedkeuringClub.tsx) —
// geen eigen mobiele Figma-node gevonden, dus één responsive bestand (twee kolommen op
// desktop via `useIsDesktop()`, onder elkaar op mobiel) i.p.v. een apart mobiel scherm.
// Alleen bereikbaar via Profiel (CoachProfile.tsx/ProfielDesktop.tsx) voor coaches met een
// `club_name`; een coach zonder club_id krijgt hier de keuze om er zelf beheerder van te
// worden (`POST /api/club`) — er bestaat geen aparte "lid, geen beheerder"-weergave, Figma
// toont die rol niet apart.
export function ClubManagement() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { user } = useAuth()
  const [club, setClub] = useState<ClubInfo | null>(null)
  const [needsCreate, setNeedsCreate] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function load() {
    apiFetch<ClubInfo>('/club')
      .then((res) => {
        setClub(res)
        setNeedsCreate(false)
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 403) {
          setNeedsCreate(true)
        }
      })
  }

  useEffect(load, [])

  async function becomeAdmin() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch('/club', { method: 'POST', body: JSON.stringify({}) })
      load()
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setBusy(false)
    }
  }

  async function generateInviteLink() {
    setBusy(true)
    try {
      await apiFetch('/club/invite-link', { method: 'POST' })
      load()
    } finally {
      setBusy(false)
    }
  }

  async function approve(id: number) {
    setBusy(true)
    try {
      await apiFetch(`/club/coaches/${id}/approve`, { method: 'POST' })
      load()
    } finally {
      setBusy(false)
    }
  }

  async function decline(id: number) {
    setBusy(true)
    try {
      await apiFetch(`/club/coaches/${id}/decline`, { method: 'POST' })
      load()
    } finally {
      setBusy(false)
    }
  }

  async function resolveReport(id: number) {
    setBusy(true)
    try {
      await apiFetch(`/club/reports/${id}/resolve`, { method: 'POST' })
      load()
    } finally {
      setBusy(false)
    }
  }

  if (!user) return null

  if (needsCreate) {
    return (
      <CoachLayout>
        <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
          <div className="flex w-[480px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
            <h1 className="font-heading text-[22px] font-bold">Clubbeheer starten</h1>
            {user.clubName ? (
              <>
                <p className="text-sm text-muted-2">
                  Word beheerder van <strong>{user.clubName}</strong>. Daarna kun je andere coaches via een
                  uitnodigingslink laten aansluiten — die wachten dan op jouw goedkeuring voordat ze vindbaar
                  zijn voor atleten.
                </p>
                {error && <p className="text-sm text-accent">{error}</p>}
                <Button variant="primary" disabled={busy} onClick={becomeAdmin}>
                  Beheerder worden van {user.clubName}
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-2">
                Stel eerst een clubnaam in via je profiel voordat je clubbeheer kunt starten.
              </p>
            )}
            <Button variant="outline" onClick={() => navigate(-1)}>
              Terug
            </Button>
          </div>
        </div>
      </CoachLayout>
    )
  }

  if (!club) return null

  const pendingPanel = (
    <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-2xl border border-line bg-card px-[18px] py-4">
      <p className="font-heading text-base font-bold">Wacht op goedkeuring ({club.pending.length})</p>
      {club.pending.length === 0 && <p className="py-3 text-sm text-muted">Niemand wacht op goedkeuring.</p>}
      {club.pending.map((c) => (
        <div key={c.id} className="flex items-center gap-2.5 border-t border-divider py-3 first:border-t-0">
          <Avatar name={c.name} size={32} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{c.name}</span>
            <span className="block text-xs text-muted">
              Aangemeld {new Date(c.registeredAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })} · {c.email}
            </span>
          </span>
          <Button variant="outline" disabled={busy} onClick={() => decline(c.id)}>
            Weigeren
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => approve(c.id)}>
            Goedkeuren
          </Button>
        </div>
      ))}

      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted">Coaches van de club ({club.approved.length})</p>
      {club.approved.map((c) => (
        <div key={c.id} className="flex items-center gap-2.5 border-t border-divider py-3 first:border-t-0">
          <Avatar name={c.name} size={32} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{c.name}</span>
            <span className="block text-xs text-muted">
              {c.disciplines.join(' + ') || '—'} · {c.athleteCount} atleten
            </span>
          </span>
          <Tag label={c.isClubAdmin ? 'Beheerder' : 'Goedgekeurd'} variant="success" />
        </div>
      ))}
    </div>
  )

  const clubPanel = (
    <div className="flex w-full flex-col gap-1 rounded-2xl border border-line bg-card px-[18px] py-4 md:w-[440px] md:shrink-0">
      <p className="font-heading text-base font-bold">Club</p>
      <div className="border-t border-divider py-3 first:border-t-0">
        <p className="text-sm font-semibold">Verwerkingsverantwoordelijke</p>
        <p className="text-xs text-muted">{club.name}</p>
      </div>
      <div className="border-t border-divider py-3">
        <p className="text-sm font-semibold">Vertrouwenspersoon</p>
        <p className="text-xs text-muted">{club.trustPersonEmail ?? 'Nog niet ingesteld'}</p>
      </div>
      <div className="border-t border-divider py-3">
        <p className="text-sm font-semibold">Oefeningenbibliotheek</p>
        <p className="text-xs text-muted">
          Standaard + {club.exerciseLibrary.clubCount} eigen oefening{club.exerciseLibrary.clubCount === 1 ? '' : 'en'}
        </p>
      </div>
      <div className="border-t border-divider py-3">
        <p className="text-sm font-semibold">Uitnodigingslink</p>
        {club.inviteLink ? (
          <>
            <p className="break-all text-xs text-accent">{club.inviteLink.url}</p>
            <p className="text-xs text-muted">
              Werkt tot {new Date(club.inviteLink.expiresAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}
            </p>
          </>
        ) : (
          <p className="text-xs text-muted">Nog geen actieve link.</p>
        )}
        <Button variant="outline" className="mt-2" disabled={busy} onClick={generateInviteLink}>
          {club.inviteLink ? 'Nieuwe link maken' : 'Link maken'}
        </Button>
      </div>
      <div className="mt-2 rounded-xl border border-line bg-bg p-3 text-[13px] text-muted-2">
        Alleen goedgekeurde coaches zijn vindbaar voor atleten en zien gezondheidsgegevens.
      </div>
    </div>
  )

  // Meldingen uit "Gesprek melden" (melden/blokkeren) die een van de club z'n eigen coaches
  // raken — geen eigen Figma-node, een vrije toevoeging bovenop 8.28 zodat deze meldingen
  // (die al wél echt werden opgeslagen) ook ergens leesbaar zijn.
  const reportsPanel = (
    <div className="flex w-full flex-col gap-1 rounded-2xl border border-line bg-card px-[18px] py-4 md:w-[360px] md:shrink-0">
      <p className="font-heading text-base font-bold">Meldingen ({club.reports.length})</p>
      {club.reports.length === 0 && <p className="py-3 text-sm text-muted">Geen openstaande meldingen.</p>}
      {club.reports.map((r) => (
        <div key={r.id} className="flex items-center gap-2.5 border-t border-divider py-3 first:border-t-0">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              {r.reporterName} meldde {r.reportedName}
            </span>
            <span className="block text-xs text-muted">
              {new Date(r.createdAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}
            </span>
          </span>
          <Button variant="outline" disabled={busy} onClick={() => resolveReport(r.id)}>
            Afgehandeld
          </Button>
        </div>
      ))}
    </div>
  )

  if (isDesktop) {
    return (
      <CoachLayout>
        <div className="flex h-screen flex-col px-7 py-6 text-ink">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="text-sm text-muted-2">{club.name} · clubbeheer</p>
              <h1 className="font-heading text-[28px] font-bold">Coaches goedkeuren</h1>
            </div>
          </div>
          <div className="mt-4 flex min-h-0 flex-1 gap-4">
            {pendingPanel}
            {clubPanel}
            {reportsPanel}
          </div>
        </div>
      </CoachLayout>
    )
  }

  return (
    <CoachLayout>
      <div className="px-6 pt-12 pb-10 text-ink">
        <TopBar title="Coaches goedkeuren" subtitle={`${club.name} · clubbeheer`} onBack={() => navigate(-1)} />
        <div className="mt-4 flex flex-col gap-4">
          {pendingPanel}
          {clubPanel}
          {reportsPanel}
        </div>
      </div>
    </CoachLayout>
  )
}
