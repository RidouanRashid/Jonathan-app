import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { CheckEmailDesktop } from './CheckEmailDesktop'

// Figma 1.10 "Check je mail" (node 183:1366). Geen TopBar. Wordt hergebruikt na
// "Link versturen" (1.9) — zie Uitleg.
export function CheckEmail() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const location = useLocation()
  const email = (location.state as { email?: string } | null)?.email ?? ''

  if (isDesktop) {
    return <CheckEmailDesktop email={email} navigate={navigate} />
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-bg px-6 pt-20 text-center text-ink">
      <div className="text-4xl">✉️</div>
      <h1 className="mt-4 font-heading text-xl font-bold">Check je mail</h1>
      <p className="mt-2 text-sm text-muted">
        We hebben een link gestuurd naar {email || 'je e-mailadres'}. De link werkt 1 uur.
      </p>

      <button
        type="button"
        onClick={() => email && apiFetch('/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }) })}
        className="mt-4 text-sm font-semibold text-accent"
      >
        Geen mail? Kijk in je spam of stuur opnieuw
      </button>

      <Button variant="outline" onClick={() => navigate('/inloggen')} className="mt-10 w-full">
        Terug naar inloggen
      </Button>
    </div>
  )
}
