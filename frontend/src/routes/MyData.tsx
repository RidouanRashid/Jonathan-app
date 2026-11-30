import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../components/TopBar'
import { apiFetch } from '../lib/api'

interface MyData {
  email: string
  name: string
  birth_date: string | null
  parent_email: string | null
  parent_consent_at: string | null
  health_data_consent_at: string | null
  created_at: string
}

const FIELD_LABELS: Record<keyof MyData, string> = {
  email: 'E-mailadres',
  name: 'Naam',
  birth_date: 'Geboortedatum',
  parent_email: 'E-mail ouder/verzorger',
  parent_consent_at: 'Ouderlijke toestemming gegeven op',
  health_data_consent_at: 'Toestemming gezondheidsgegevens gegeven op',
  created_at: 'Account aangemaakt op',
}

// Gedeeld tussen coach en atleet — toont letterlijk wat PrivacyController::myData() teruggeeft.
export function MyData() {
  const navigate = useNavigate()
  const [data, setData] = useState<MyData | null>(null)

  useEffect(() => {
    apiFetch<MyData>('/privacy/my-data').then(setData)
  }, [])

  if (!data) return null

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Mijn gegevens" subtitle="Wat de app over je bewaart" onBack={() => navigate(-1)} />

      <div className="mt-4 divide-y divide-divider rounded-lg bg-card">
        {(Object.keys(FIELD_LABELS) as Array<keyof MyData>).map((key) =>
          data[key] ? (
            <div key={key} className="p-3">
              <span className="block text-xs text-muted">{FIELD_LABELS[key]}</span>
              <span className="block font-semibold">{data[key]}</span>
            </div>
          ) : null,
        )}
      </div>
    </div>
  )
}
