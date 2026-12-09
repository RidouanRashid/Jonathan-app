import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch, ApiError } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { AgeDesktop } from './AgeDesktop'

// Figma 1.6 "Leeftijd en ouder" (node 183:1227), stap 2 van 4.
export function Age() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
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

  if (isDesktop) {
    return <AgeDesktop navigate={navigate} />
  }

  async function handleSubmit() {
    setError(null)
    setSubmitting(true)
    try {
      await apiFetch('/onboarding/age', {
        method: 'POST',
        body: JSON.stringify({ birth_date: birthDate, parent_email: isMinor ? parentEmail : undefined }),
      })
      navigate(isMinor ? '/onboarding/toestemming-onder-16' : '/onboarding/toestemming-klachten')
    } catch (e) {
      setError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Account aanmaken" subtitle="Atleet · stap 2 van 4" onBack={() => navigate(-1)} />

      <div className="mt-4 flex flex-col gap-4">
        <InputField
          label="Geboortedatum"
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          required
        />

        {isMinor && (
          <>
            <div className="rounded-lg bg-accent-soft p-4 text-sm text-accent-text">
              Je bent jonger dan 16. Dan vragen we eerst toestemming aan je ouder of verzorger.
            </div>
            <InputField
              label="E-mail van je ouder of verzorger"
              type="email"
              placeholder="ouder@voorbeeld.nl"
              value={parentEmail}
              onChange={(e) => setParentEmail(e.target.value)}
              required
            />
            <p className="text-xs text-muted">
              Je ouder krijgt een mail met uitleg en één knop om toestemming te geven. Intussen kun je de app al
              bekijken.
            </p>
          </>
        )}

        {error && <p className="text-sm text-accent">{error}</p>}

        <Button variant="primary" disabled={submitting || !birthDate} onClick={handleSubmit} className="mt-2 w-full">
          Volgende
        </Button>
      </div>
    </div>
  )
}
