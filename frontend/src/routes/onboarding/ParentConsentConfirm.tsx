import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apiFetch } from '../../lib/api'

// Landingspagina achter de link uit OnboardingController::sendParentConsentMail
// ("/toestemming-ouder?token=..."), geen Figma-node voor gevonden (1.11's "Uitleg"-tekst
// verwijst naar "een mail (10.1)" — geen sectie 10 bestaat in het Figma-bestand) — zonder
// deze pagina was de bestaande `POST /api/onboarding/consent/parent` nooit bereikbaar en
// kon een ouder dus nooit daadwerkelijk toestemming geven. Geen inlog nodig (de ouder heeft
// geen account), geen TopBar/Sidebar (buiten de normale ingelogde app-navigatie).
export function ParentConsentConfirm() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [status, setStatus] = useState<'bezig' | 'gelukt' | 'mislukt'>('bezig')

  useEffect(() => {
    if (!token) {
      setStatus('mislukt')
      return
    }
    apiFetch('/onboarding/consent/parent', { method: 'POST', body: JSON.stringify({ token }) })
      .then(() => setStatus('gelukt'))
      .catch(() => setStatus('mislukt'))
  }, [token])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <div className="w-full max-w-[420px] rounded-2xl border border-line bg-card p-8">
        {status === 'bezig' && (
          <>
            <div className="text-4xl">🛡</div>
            <h1 className="mt-4 font-heading text-xl font-bold">Toestemming verwerken…</h1>
          </>
        )}
        {status === 'gelukt' && (
          <>
            <div className="text-4xl">✓</div>
            <h1 className="mt-4 font-heading text-xl font-bold">Bedankt voor je toestemming</h1>
            <p className="mt-2 text-sm text-muted">
              Je kind kan nu chatten met de coach en klachten of ziekmeldingen doorgeven. Dit kun je altijd
              terugdraaien via Privacy &amp; account in de app van je kind.
            </p>
          </>
        )}
        {status === 'mislukt' && (
          <>
            <div className="text-4xl">✕</div>
            <h1 className="mt-4 font-heading text-xl font-bold">Link verlopen of al gebruikt</h1>
            <p className="mt-2 text-sm text-muted">
              Vraag je kind om in de app op &quot;Mail opnieuw sturen&quot; te tikken voor een nieuwe link.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
