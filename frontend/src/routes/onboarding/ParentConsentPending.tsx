import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { ParentConsentPendingDesktop } from './ParentConsentPendingDesktop'

interface MyData {
  parent_email: string | null
}

// Figma 1.11 "Toestemming – onder 16" (node 247:2600), vervangt 1.7 voor atleten <16 — zij
// kunnen zelf niet akkoord gaan met het opslaan van hun eigen gezondheidsgegevens, hun ouder
// doet dat (zie OnboardingController::setAge/sendParentConsentMail). Tot de ouder reageert
// kan de atleet al wel rondkijken en afronden (zie 4.19/9.31's "wachten op ouder"-banner op
// /vandaag) — dit scherm blokkeert de rest van onboarding dus bewust niet.
export function ParentConsentPending() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [parentEmail, setParentEmail] = useState<string | null>(null)
  const [resent, setResent] = useState(false)

  useEffect(() => {
    apiFetch<MyData>('/privacy/my-data').then((data) => setParentEmail(data.parent_email))
  }, [])

  if (isDesktop) {
    return <ParentConsentPendingDesktop navigate={navigate} />
  }

  async function resend() {
    setResent(false)
    await apiFetch('/onboarding/consent/parent/resend', { method: 'POST' })
    setResent(true)
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Toestemming" subtitle="Atleet · stap 3 van 4" onBack={() => navigate(-1)} />

      <div className="mt-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-2xl text-accent">🛡</div>
      <h1 className="mt-4 text-center font-heading text-xl font-bold">Je ouder beslist</h1>
      <p className="mt-2 text-center text-sm text-muted">
        Omdat je jonger bent dan 16, geeft je ouder of verzorger toestemming voor je gezondheidsgegevens.
      </p>

      <div className="mt-4 flex items-center gap-3 rounded-lg bg-card p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-subtle" aria-hidden="true">✉</span>
        <span className="flex-1">
          <span className="block text-sm font-semibold">Mail verstuurd</span>
          <span className="block text-xs text-muted">{parentEmail ?? '…'}</span>
        </span>
        <Tag label="In afwachting" variant="accent" />
      </div>

      <p className="mt-4 text-xs font-semibold text-muted">TOT JE OUDER AKKOORD GEEFT</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-card p-4">
        <div className="flex items-center gap-2 py-2 text-sm">
          <span aria-hidden="true">✓</span>
          <span>Je schema bekijken</span>
        </div>
        <div className="flex items-center gap-2 py-2 text-sm">
          <span aria-hidden="true">✓</span>
          <span>Afronden met alleen de status</span>
        </div>
        <div className="flex items-center gap-2 py-2 text-sm text-muted">
          <span aria-hidden="true">✕</span>
          <span>Chatten met je coach</span>
        </div>
        <div className="flex items-center gap-2 py-2 text-sm text-muted">
          <span aria-hidden="true">✕</span>
          <span>Klachten en ziekmeldingen</span>
        </div>
      </div>

      <button type="button" onClick={resend} className="mt-4 block w-full text-center text-sm font-semibold text-accent">
        {resent ? 'Mail opnieuw verstuurd' : 'Mail opnieuw sturen'}
      </button>

      <Button variant="primary" onClick={() => navigate('/onboarding/meldingen')} className="mt-6 w-full">
        Verder
      </Button>
    </div>
  )
}
