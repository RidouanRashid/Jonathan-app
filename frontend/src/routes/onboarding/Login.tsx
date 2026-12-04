import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Checkbox } from '../../components/Checkbox'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useAuth, type User } from '../../lib/AuthContext'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { LoginDesktop } from './LoginDesktop'

// Figma 1.4 "Inloggen" (node 9:292) — root-scherm, geen TopBar/terugknop.
export function Login() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { refresh } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (isDesktop) {
    return <LoginDesktop navigate={navigate} />
  }

  async function handleSubmit() {
    setError(null)
    setSubmitting(true)
    try {
      const user = await apiFetch<User>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, remember }),
      })
      localStorage.setItem('lastUserName', user.name)
      await refresh()
      navigate(user.isCoach && !user.isAthlete ? '/overzicht' : '/vandaag')
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg px-6 pt-16 text-ink">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-heading text-sm font-bold text-white">
          CA
        </div>
        <span className="font-heading text-lg font-semibold">Coach Atleet</span>
      </div>
      <p className="mt-1 text-xs text-muted">Voor coaches én atleten</p>
      <h1 className="mt-6 font-heading text-2xl font-bold">Welkom terug</h1>

      <div className="mt-6 flex flex-col gap-4">
        <InputField label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <InputField
          label="Wachtwoord"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Checkbox
          label="Blijf ingelogd"
          description="Op dit apparaat, tot je uitlogt"
          checked={remember}
          onChange={setRemember}
        />

        <button
          type="button"
          onClick={() => navigate('/wachtwoord-vergeten')}
          className="self-end text-sm font-semibold text-accent"
        >
          Wachtwoord vergeten?
        </button>

        {error && <p className="text-sm text-accent">{error}</p>}

        <Button variant="primary" disabled={submitting} onClick={handleSubmit} className="mt-2 w-full">
          Inloggen
        </Button>

        <div className="my-2 flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-line" />
          of
          <span className="h-px flex-1 bg-line" />
        </div>

        {/* Apple/Google: optioneel, komt later (zie CLAUDE.md) — nog niet functioneel. */}
        <Button variant="outline" disabled className="w-full">
          Doorgaan met Apple
        </Button>
        <Button variant="outline" disabled className="w-full">
          Doorgaan met Google
        </Button>
      </div>
    </div>
  )
}
