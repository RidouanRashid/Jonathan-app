import { useState } from 'react'
import { useLocation, useSearchParams, type useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Checkbox } from '../../components/Checkbox'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useAuth, type User } from '../../lib/AuthContext'
import { AuthSplitLayout } from './AuthSplitLayout'

// 8.2 "Account aanmaken" (node 201:1746). Mobiel kiest de rol op een los scherm vooraf
// (1.1 Welkom) en geeft 'm door via navigatie-state; web slaat /welkom meestal over (begint
// bij /inloggen), dus hier zit de rolkeuze ook zelf op het formulier als segment. Eerder
// negeerde dit scherm `location.state.role` volledig en begon altijd op "Ik ben coach" —
// echte bug: wie via /welkom (bv. een gedeelde link) toch "Ik ben atleet" had gekozen, kreeg
// hier alsnog het coach-formulier. Nu gebruikt de segment-toggle die state als startwaarde,
// maar blijft net zo goed met eigen lokale state verder (de toggle overschrijft 'm gewoon).
export function RegisterDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const { refresh } = useAuth()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const clubInviteSlug = searchParams.get('club')
  const initialRole = (location.state as { role?: 'athlete' | 'coach' } | null)?.role
  const [isCoach, setIsCoach] = useState(initialRole !== 'athlete')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [clubName, setClubName] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailInUse, setEmailInUse] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    setError(null)
    setEmailInUse(false)
    if (!agreed) {
      setError('Ga akkoord met de privacyverklaring om door te gaan.')
      return
    }
    setSubmitting(true)
    try {
      const user = await apiFetch<User>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
          club_name: clubName || undefined,
          club_invite_slug: clubInviteSlug || undefined,
          is_athlete: !isCoach,
          is_coach: isCoach,
        }),
      })
      await refresh()
      // 1.12 "Wachten op goedkeuring club": alleen bij registratie via een geldige
      // club-uitnodigingslink. 3.16: 2FA is daarna sowieso verplicht voor coaches.
      if (user.coachApprovalPending) {
        navigate('/onboarding/goedkeuring-club')
      } else {
        navigate(isCoach ? '/beveiliging' : '/onboarding/leeftijd')
      }
    } catch (e) {
      // Figma 1.14 "Account aanmaken – e-mail in gebruik" (geen apart web-node, zelfde
      // formulier): 2 uitwegen i.p.v. alleen een foutmelding.
      if (e instanceof ApiError && e.message === 'email_in_use') {
        setEmailInUse(true)
      }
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
      {emailInUse && (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => navigate('/inloggen')}>
            Inloggen
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => navigate('/wachtwoord-vergeten')}>
            Wachtwoord vergeten
          </Button>
        </div>
      )}

      <Button variant="primary" disabled={submitting} onClick={handleSubmit} className="w-full">
        Account aanmaken
      </Button>
    </AuthSplitLayout>
  )
}
