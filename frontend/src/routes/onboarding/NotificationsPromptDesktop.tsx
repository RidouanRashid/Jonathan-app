import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { OnboardingCardLayout } from './OnboardingCardLayout'

const ITEMS: Array<[string, string]> = [
  ['Na de training', 'Afronden met één tik'],
  ['Nieuw schema', 'Zodra je coach publiceert'],
  ['Bericht van je coach', 'In de chat'],
]

// 9.4 "Meldingen toestaan" (node 206:2674). Figma's "Browservraag"-mockup (de native
// browser-toestemmingspopup) wordt niet zelf nagebouwd — `Notification.requestPermission()`
// toont de échte browserdialoog al, een eigen mockup ernaast zou misleidend zijn.
export function NotificationsPromptDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [submitting, setSubmitting] = useState(false)

  async function enable() {
    setSubmitting(true)
    try {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission()
        if (permission === 'granted' && 'serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.ready
          const subscription = await registration.pushManager.getSubscription()
          if (subscription) {
            await apiFetch('/push/subscribe', {
              method: 'POST',
              body: JSON.stringify({ endpoint: subscription.endpoint, keys: { p256dh: subscription.toJSON().keys?.p256dh, auth: subscription.toJSON().keys?.auth } }),
            })
          }
        }
      }
    } catch {
      // Meldingen zijn optioneel.
    } finally {
      setSubmitting(false)
      navigate('/coach-zoeken')
    }
  }

  return (
    <OnboardingCardLayout step="Stap 4 van 4" title="Zet meldingen aan">
      <p className="text-sm text-muted-2">We sturen er weinig:</p>
      <div className="flex flex-col gap-1">
        {ITEMS.map(([label, sub]) => (
          <p key={label} className="text-sm font-semibold">
            • {label} <span className="font-normal text-muted">— {sub}</span>
          </p>
        ))}
      </div>
      <Button variant="primary" disabled={submitting} onClick={enable} className="w-full">
        Meldingen aanzetten
      </Button>
      <button type="button" disabled={submitting} onClick={() => navigate('/coach-zoeken')} className="text-center text-sm text-muted">
        Niet nu
      </button>
    </OnboardingCardLayout>
  )
}
