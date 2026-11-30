import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../components/TopBar'
import { Button } from '../components/Button'
import { InputField } from '../components/InputField'
import { apiFetch } from '../lib/api'
import { useAuth } from '../lib/AuthContext'

// Figma 5.21 "Account verwijderen" — gedeeld tussen coach (3.14) en atleet (5.20), zelfde
// "type VERWIJDER"-bevestiging per CLAUDE.md.
export function AccountDelete() {
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setSaving(true)
    setError(null)
    try {
      await apiFetch('/account/delete', { method: 'POST', body: JSON.stringify({ confirmation }) })
      setUser(null)
      navigate('/welkom')
    } catch {
      setError('Typ precies VERWIJDER om te bevestigen.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Account verwijderen?" onBack={() => navigate(-1)} />
      <p className="mt-2 text-sm text-muted">
        Al je trainingen, klachten, PR&apos;s en berichten worden binnen 30 dagen gewist. Dit kun je niet ongedaan maken.
      </p>

      <p className="mt-4 rounded-lg bg-subtle p-3 text-xs text-muted">Tip: download eerst je gegevens als je ze wilt bewaren.</p>

      <div className="mt-6">
        <InputField
          label='Typ "VERWIJDER" om te bevestigen'
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          placeholder="VERWIJDER"
        />
        {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      </div>

      <div className="mt-8 flex flex-col gap-2">
        <Button variant="primary" disabled={saving || confirmation !== 'VERWIJDER'} onClick={confirm}>
          Account definitief verwijderen
        </Button>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Annuleren
        </Button>
      </div>
    </div>
  )
}
