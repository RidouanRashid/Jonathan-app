import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { OnboardingCardLayout } from './OnboardingCardLayout'

interface MyData {
  parent_email: string | null
}

// 1.11 "Toestemming – onder 16" — geen apart web-node gevonden (sectie 8/9 bevat alleen
// 9.1 Leeftijd en ouder, geen eigen "wachten op ouder"-tussenstap); dezelfde inhoud als
// mobiel, in de bestaande `OnboardingCardLayout` net als 9.1/9.2/9.4.
export function ParentConsentPendingDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [parentEmail, setParentEmail] = useState<string | null>(null)
  const [resent, setResent] = useState(false)

  useEffect(() => {
    apiFetch<MyData>('/privacy/my-data').then((data) => setParentEmail(data.parent_email))
  }, [])

  async function resend() {
    setResent(false)
    await apiFetch('/onboarding/consent/parent/resend', { method: 'POST' })
    setResent(true)
  }

  return (
    <OnboardingCardLayout step="Stap 3 van 4" title="Je ouder beslist">
      <p className="text-sm text-muted-2">
        Omdat je jonger bent dan 16, geeft je ouder of verzorger toestemming voor je gezondheidsgegevens.
      </p>

      <div className="flex items-center gap-3 rounded-xl border border-line bg-bg px-3.5 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-subtle" aria-hidden="true">✉</span>
        <span className="flex-1">
          <span className="block text-sm font-semibold">Mail verstuurd</span>
          <span className="block text-xs text-muted">{parentEmail ?? '…'}</span>
        </span>
        <Tag label="In afwachting" variant="accent" />
      </div>

      <p className="text-xs font-semibold text-muted-2">TOT JE OUDER AKKOORD GEEFT</p>
      <div className="divide-y divide-divider rounded-xl border border-line">
        <div className="flex items-center gap-2 px-3.5 py-2.5 text-sm">
          <span aria-hidden="true">✓</span>
          <span>Je schema bekijken</span>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2.5 text-sm">
          <span aria-hidden="true">✓</span>
          <span>Afronden met alleen de status</span>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2.5 text-sm text-muted">
          <span aria-hidden="true">✕</span>
          <span>Chatten met je coach</span>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2.5 text-sm text-muted">
          <span aria-hidden="true">✕</span>
          <span>Klachten en ziekmeldingen</span>
        </div>
      </div>

      <button type="button" onClick={resend} className="text-center text-sm font-semibold text-accent">
        {resent ? 'Mail opnieuw verstuurd' : 'Mail opnieuw sturen'}
      </button>

      <Button variant="primary" onClick={() => navigate('/onboarding/meldingen')} className="w-full">
        Verder
      </Button>
    </OnboardingCardLayout>
  )
}
