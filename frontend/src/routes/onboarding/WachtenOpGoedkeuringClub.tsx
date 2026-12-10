import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { useAuth } from '../../lib/AuthContext'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { OnboardingCardLayout } from './OnboardingCardLayout'

// Figma 1.12 "Wachten op goedkeuring club" (`247:2666`) / 8.27 (web, `253:2830`) — alleen
// getoond direct na registratie via een geldige club-uitnodigingslink (zie
// AuthController::register()/migratie 026: een toevallig gelijke vrije-tekst clubnaam maakt
// een coach nooit pending, alleen een echte uitnodigingslink doet dat). Geen eigen desktop-
// bestand: de kaart-layout van OnboardingCardLayout.tsx dekt beide, net als 1.11/9.4.
export function WachtenOpGoedkeuringClub() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { user } = useAuth()

  if (!user) return null

  const steps = (
    <div className="mt-4 divide-y divide-divider rounded-2xl border border-line bg-card">
      <div className="flex items-center gap-2.5 p-3.5">
        <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-success-soft text-xs" aria-hidden="true">
          ✓
        </span>
        <span className="flex-1 text-sm font-semibold">Account aangemaakt</span>
      </div>
      <div className="flex items-center gap-2.5 p-3.5">
        <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-success-soft text-xs" aria-hidden="true">
          ✓
        </span>
        <span className="flex-1 text-sm font-semibold">Club gekozen: {user.clubName ?? '—'}</span>
      </div>
      <div className="flex items-center gap-2.5 p-3.5">
        <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-subtle text-xs" aria-hidden="true">
          ✕
        </span>
        <span className="flex-1 text-sm font-semibold text-muted-2">Goedkeuring door de clubbeheerder</span>
        <Tag label="Wacht" />
      </div>
    </div>
  )

  const info = (
    <div className="mt-4 rounded-2xl border border-line bg-bg p-3.5 text-[13px] text-muted-2">
      Tot die tijd kun je rondkijken en trainingen voorbereiden. Atleten kunnen je nog niet vinden en je ziet nog geen gezondheidsgegevens.
    </div>
  )

  if (isDesktop) {
    return (
      <OnboardingCardLayout step="Coach" title="Je club keurt je goed">
        <p className="text-sm text-muted-2">
          De beheerder van {user.clubName ?? 'je club'} controleert je coachaccount. Meestal binnen een dag.
        </p>
        {steps}
        {info}
        <Button variant="primary" className="mt-2 w-full" onClick={() => navigate('/beveiliging')}>
          Rondkijken
        </Button>
      </OnboardingCardLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Bijna klaar" subtitle={`Coach · ${user.clubName ?? ''}`} />

      <div className="mt-4 flex flex-col items-center text-center">
        <div className="flex h-[72px] w-[72px] items-center justify-center rounded-[22px] bg-accent-soft text-3xl" aria-hidden="true">
          🛡
        </div>
        <h1 className="mt-3 font-heading text-2xl font-bold">Je club keurt je goed</h1>
        <p className="mt-2 text-sm text-muted-2">
          De beheerder van {user.clubName ?? 'je club'} controleert je coachaccount. Meestal binnen een dag.
        </p>
      </div>

      {steps}
      {info}

      <Button variant="primary" className="mt-6 w-full" onClick={() => navigate('/beveiliging')}>
        Rondkijken
      </Button>
    </div>
  )
}
