import { useMemo, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { OnboardingCardLayout } from './OnboardingCardLayout'

// 9.1 "Leeftijd en ouder" (node 206:2622).
export function AgeDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [birthDate, setBirthDate] = useState('')
  const [parentEmail, setParentEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isMinor = useMemo(() => {
    if (!birthDate) return false
    const birth = new Date(birthDate)
    const age = (Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    return age < 16
  }, [birthDate])

  async function handleSubmit() {
    setError(null)
    setSubmitting(true)
    try {
      await apiFetch('/onboarding/age', { method: 'POST', body: JSON.stringify({ birth_date: birthDate, parent_email: isMinor ? parentEmail : undefined }) })
      navigate(isMinor ? '/onboarding/toestemming-onder-16' : '/onboarding/toestemming-klachten')
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <OnboardingCardLayout step="Stap 1 van 4" title="Hoe oud ben je?">
      <InputField label="Geboortedatum" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required />
      {isMinor && (
        <>
          <div className="rounded-xl bg-accent-soft px-3 py-2.5 text-[13px] text-accent-text">Je bent jonger dan 16. Daarom vragen we een ouder om toestemming.</div>
          <InputField label="E-mail van je ouder" type="email" placeholder="ouder@voorbeeld.nl" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} required />
        </>
      )}
      {error && <p className="text-sm text-accent">{error}</p>}
      <Button variant="primary" disabled={submitting || !birthDate} onClick={handleSubmit} className="w-full">
        Volgende
      </Button>
    </OnboardingCardLayout>
  )
}
