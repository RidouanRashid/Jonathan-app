import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { ForgotPasswordDesktop } from './ForgotPasswordDesktop'

// Figma 1.9 "Wachtwoord vergeten" (node 183:1345).
export function ForgotPassword() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (isDesktop) {
    return <ForgotPasswordDesktop navigate={navigate} />
  }

  async function handleSubmit() {
    setSubmitting(true)
    try {
      await apiFetch('/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }) })
      navigate('/wachtwoord-vergeten/verzonden', { state: { email } })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Wachtwoord vergeten" onBack={() => navigate(-1)} />

      <p className="mt-4 text-sm text-muted">
        Vul je e-mail in. Je krijgt een link om een nieuw wachtwoord te kiezen.
      </p>

      <div className="mt-4">
        <InputField
          label="E-mail"
          type="email"
          placeholder="sanne@voorbeeld.nl"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>

      <Button variant="primary" disabled={submitting || !email} onClick={handleSubmit} className="mt-6 w-full">
        Link versturen
      </Button>
    </div>
  )
}
