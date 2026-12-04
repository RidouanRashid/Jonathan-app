import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { AuthSplitLayout } from './AuthSplitLayout'

// 8.3 "Wachtwoord vergeten" (node 203:2025): Figma toont dit als een modaal venster over
// 8.1 heen; hier als eigen pagina op dezelfde /wachtwoord-vergeten-route, consistent met
// hoe elk ander modaal scherm in deze retrofit wordt gebouwd.
export function ForgotPasswordDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
    <AuthSplitLayout>
      <h1 className="font-heading text-2xl font-bold">Wachtwoord vergeten</h1>
      <p className="text-sm text-muted-2">Vul je e-mail in. Je krijgt een link om een nieuw wachtwoord te kiezen; de link werkt 1 uur.</p>
      <InputField label="E-mail" type="email" placeholder="sanne@voorbeeld.nl" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <div className="flex gap-2.5">
        <Button variant="outline" className="flex-1" onClick={() => navigate(-1)}>
          Annuleren
        </Button>
        <Button variant="primary" className="flex-1" disabled={submitting || !email} onClick={handleSubmit}>
          Link versturen
        </Button>
      </div>
    </AuthSplitLayout>
  )
}
