import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Checkbox } from '../../components/Checkbox'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useAuth } from '../../lib/AuthContext'
import { AuthSplitLayout } from './AuthSplitLayout'

// 8.2 "Account aanmaken" (node 201:1746). Mobiel kiest de rol op een los scherm vooraf
// (1.1 Welkom) en geeft 'm door via navigatie-state; web slaat /welkom over (begint bij
// /inloggen), dus hier zit de rolkeuze zelf op het formulier als segment, met eigen lokale
// state i.p.v. navigatie-state.
export function RegisterDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const { refresh } = useAuth()
  const [isCoach, setIsCoach] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [clubName, setClubName] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    setError(null)
    if (!agreed) {
      setError('Ga akkoord met de privacyverklaring om door te gaan.')
      return
    }
    setSubmitting(true)
    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, club_name: clubName || undefined, is_athlete: !isCoach, is_coach: isCoach }),
      })
      await refresh()
      navigate(isCoach ? '/overzicht' : '/onboarding/leeftijd')
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout>
      <h1 className="font-heading text-3xl font-bold">Account aanmaken</h1>

      <div className="flex gap-1 rounded-xl bg-chip p-1">
        <button
          type="button"
          onClick={() => setIsCoach(false)}
          className={`h-9 flex-1 rounded-[9px] text-[13px] font-bold ${!isCoach ? 'bg-card text-ink' : 'text-muted-2'}`}
        >
          Ik ben atleet
        </button>
        <button
          type="button"
          onClick={() => setIsCoach(true)}
          className={`h-9 flex-1 rounded-[9px] text-[13px] font-bold ${isCoach ? 'bg-card text-ink' : 'text-muted-2'}`}
        >
          Ik ben coach
        </button>
      </div>

      <InputField label="Volledige naam" value={name} onChange={(e) => setName(e.target.value)} required />
      <InputField label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <InputField label="Wachtwoord" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <InputField label={isCoach ? 'Club' : 'Club (optioneel)'} value={clubName} onChange={(e) => setClubName(e.target.value)} required={isCoach} />

      {!isCoach && (
        <div className="rounded-xl border border-line bg-bg px-3 py-2.5 text-[13px] text-muted-2">
          Atleet jonger dan 16? Dan vragen we daarna het e-mailadres van een ouder en een aparte toestemming voor klachtgegevens.
        </div>
      )}

      <Checkbox
        label="Ik ga akkoord met de privacyverklaring"
        description={isCoach ? 'Ik verwerk gezondheidsgegevens van mijn atleten zorgvuldig.' : 'Ook voor het opslaan van klachten en blessures.'}
        checked={agreed}
        onChange={setAgreed}
      />

      {error && <p className="text-sm text-accent">{error}</p>}

      <Button variant="primary" disabled={submitting} onClick={handleSubmit} className="w-full">
        Account aanmaken
      </Button>
    </AuthSplitLayout>
  )
}
