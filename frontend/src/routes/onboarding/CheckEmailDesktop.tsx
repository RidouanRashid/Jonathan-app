import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { AuthSplitLayout } from './AuthSplitLayout'

// 8.4 "Check je mail" (node 206:2389).
export function CheckEmailDesktop({ email, navigate }: { email: string; navigate: ReturnType<typeof useNavigate> }) {
  return (
    <AuthSplitLayout>
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="text-4xl" aria-hidden="true">
          ✉️
        </span>
        <h1 className="font-heading text-2xl font-bold">Check je mail</h1>
        <p className="text-sm text-muted-2">We hebben een link gestuurd naar {email || 'je e-mailadres'}. De link werkt 1 uur.</p>
        <button
          type="button"
          onClick={() => email && apiFetch('/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }) })}
          className="text-sm font-semibold text-accent"
        >
          Geen mail? Kijk in je spam of stuur opnieuw
        </button>
        <Button variant="outline" onClick={() => navigate('/inloggen')} className="mt-4 w-full">
          Terug naar inloggen
        </Button>
      </div>
    </AuthSplitLayout>
  )
}
