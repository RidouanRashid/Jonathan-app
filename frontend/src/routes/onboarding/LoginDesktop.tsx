import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Checkbox } from '../../components/Checkbox'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useAuth, type User } from '../../lib/AuthContext'
import { AuthSplitLayout } from './AuthSplitLayout'

// 8.1 "Inloggen" (node 201:1695). Figma's "Doorgaan met Apple/Google" staan er net als
// mobiel bewust uitgeschakeld bij (optioneel, "later"). "Demo: inloggen als atleet" is een
// Figma-prototype-link, geen echte functie.
export function LoginDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const { refresh } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [needsCode, setNeedsCode] = useState(false)
  const [code, setCode] = useState('')

  // 3.16: de verplichte 2FA-setup voor coaches wordt alleen direct ná registratie
  // afgedwongen (zie Register.tsx/RegisterDesktop.tsx) — niet bij elke latere login, anders
  // zou elke coach die 'm nog niet instelde voorgoed vastzitten op dit scherm.
  function afterLogin(user: User) {
    localStorage.setItem('lastUserName', user.name)
    navigate(user.isCoach && !user.isAthlete ? '/overzicht' : '/vandaag')
  }

  async function handleSubmit() {
    setError(null)
    setSubmitting(true)
    try {
      const user = await apiFetch<User>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password, remember }) })
      await refresh()
      afterLogin(user)
    } catch (e) {
      if (e instanceof ApiError && e.message === 'two_factor_required') {
        setNeedsCode(true)
        return
      }
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleVerifyCode() {
    setError(null)
    setSubmitting(true)
    try {
      const user = await apiFetch<User>('/auth/2fa/verify', { method: 'POST', body: JSON.stringify({ code }) })
      await refresh()
      afterLogin(user)
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setSubmitting(false)
    }
  }

  if (needsCode) {
    return (
      <AuthSplitLayout>
        <h1 className="font-heading text-3xl font-bold">Verificatiecode</h1>
        <p className="text-sm text-muted">Vul de 6-cijferige code uit je authenticator-app in.</p>
        <InputField label="Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" inputMode="numeric" autoFocus />
        {error && <p className="text-sm text-accent">{error}</p>}
        <Button variant="primary" disabled={submitting} onClick={handleVerifyCode} className="w-full">
          Verifiëren
        </Button>
      </AuthSplitLayout>
    )
  }

  return (
    <AuthSplitLayout>
      <h1 className="font-heading text-3xl font-bold">Welkom terug</h1>
      <InputField label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <InputField label="Wachtwoord" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

      <div className="flex items-center gap-2">
        <Checkbox label="Blijf ingelogd" checked={remember} onChange={setRemember} />
        <button type="button" onClick={() => navigate('/wachtwoord-vergeten')} className="ml-auto whitespace-nowrap text-[13px] font-bold text-accent">
          Wachtwoord vergeten?
        </button>
      </div>

      {error && <p className="text-sm text-accent">{error}</p>}

      <Button variant="primary" disabled={submitting} onClick={handleSubmit} className="w-full">
        Inloggen
      </Button>

      <p className="text-center text-xs text-muted">of</p>
      <Button variant="outline" disabled className="w-full">
        Doorgaan met Apple
      </Button>
      <Button variant="outline" disabled className="w-full">
        Doorgaan met Google
      </Button>

      <p className="flex items-center justify-center gap-1.5 text-[13px] text-muted-2">
        Nog geen account?
        <button type="button" onClick={() => navigate('/registreren')} className="font-bold text-accent">
          Account aanmaken
        </button>
      </p>
    </AuthSplitLayout>
  )
}
