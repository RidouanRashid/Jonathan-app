import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { InputField } from '../../components/InputField'
import { Checkbox } from '../../components/Checkbox'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useAuth, type User } from '../../lib/AuthContext'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { RegisterDesktop } from './RegisterDesktop'

// Figma 1.2 "Account aanmaken" (9:235) / 1.3 "Account aanmaken – coach" (100:797) —
// zelfde route, veldverschillen op basis van de rol die op 1.1 gekozen is.
export function Register() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const clubInviteSlug = searchParams.get('club')
  const isDesktop = useIsDesktop()
  const { refresh } = useAuth()
  const role = (location.state as { role?: 'athlete' | 'coach' } | null)?.role ?? 'athlete'
  const isCoach = role === 'coach'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [clubName, setClubName] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailInUse, setEmailInUse] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (isDesktop) {
    return <RegisterDesktop navigate={navigate} />
  }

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
      // Figma 1.14 "Account aanmaken – e-mail in gebruik" (node 247:2759): 2 uitwegen i.p.v.
      // alleen een foutmelding — inloggen of het wachtwoord vergeten.
      if (e instanceof ApiError && e.message === 'email_in_use') {
        setEmailInUse(true)
      }
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar
        title="Account aanmaken"
        subtitle={`${isCoach ? 'Coach' : 'Atleet'} · duurt 1 minuut`}
        onBack={() => navigate(-1)}
      />

      <div className="mt-4 flex flex-col gap-4">
        <InputField label="Volledige naam" value={name} onChange={(e) => setName(e.target.value)} required />
        <InputField
          label="E-mail"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <InputField
          label="Wachtwoord"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <InputField
          label={isCoach ? 'Club' : 'Club (optioneel)'}
          value={clubName}
          onChange={(e) => setClubName(e.target.value)}
          required={isCoach}
        />

        <Checkbox
          label="Ik ga akkoord met de privacyverklaring"
          description={
            isCoach
              ? 'Ik verwerk gezondheidsgegevens van mijn atleten zorgvuldig.'
              : 'Ook voor het opslaan van klachten en blessures.'
          }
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

        <Button variant="primary" disabled={submitting} onClick={handleSubmit} className="mt-2 w-full">
          Account aanmaken
        </Button>
      </div>
    </div>
  )
}
