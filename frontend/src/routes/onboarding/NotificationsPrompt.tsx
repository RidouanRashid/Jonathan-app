import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { NotificationsPromptDesktop } from './NotificationsPromptDesktop'

// Figma 1.8 "Meldingen toestaan" (node 183:1303). Geen TopBar/terugknop.
const ITEMS: Array<[string, string]> = [
  ['Na de training', 'Afronden met één tik'],
  ['Nieuw schema', 'Zodra je coach publiceert'],
  ['Bericht van je coach', 'In de chat'],
]

export function NotificationsPrompt() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [submitting, setSubmitting] = useState(false)

  if (isDesktop) {
    return <NotificationsPromptDesktop navigate={navigate} />
  }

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
              body: JSON.stringify({
                endpoint: subscription.endpoint,
                keys: {
                  p256dh: subscription.toJSON().keys?.p256dh,
                  auth: subscription.toJSON().keys?.auth,
                },
              }),
            })
          }
        }
      }
    } catch {
      // Meldingen zijn optioneel — Vandaag toont anders een herinnering (zie Uitleg 1.8).
    } finally {
      setSubmitting(false)
      navigate('/coach-zoeken')
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pt-16 text-ink">
      <h1 className="font-heading text-xl font-bold">🔔 Zet meldingen aan</h1>
      <p className="mt-2 text-sm text-muted">
        Dan rond je je training af met één tik, zonder de app te openen.
      </p>

      <div className="mt-6 rounded-lg bg-card p-4">
        <p className="text-xs font-semibold text-muted">COACH ATLEET · nu</p>
        <p className="mt-1 font-semibold text-ink">Hoe ging Tempo 300m + kracht?</p>
        <div className="mt-3 flex gap-2">
          <span className="rounded-full bg-chip px-3 py-1 text-xs">Ging goed 👍</span>
          <span className="rounded-full bg-chip px-3 py-1 text-xs">Niet alles</span>
        </div>
      </div>

      <p className="mt-6 text-xs font-semibold text-muted">WAT JE KRIJGT</p>
      <div className="mt-2 divide-y divide-divider">
        {ITEMS.map(([label, sublabel]) => (
          <div key={label} className="py-3">
            <p className="text-sm text-ink">{label}</p>
            <p className="text-xs text-muted">{sublabel}</p>
          </div>
        ))}
      </div>

      <Button variant="primary" disabled={submitting} onClick={enable} className="mt-6 w-full">
        Meldingen aanzetten
      </Button>
      <button
        type="button"
        disabled={submitting}
        onClick={() => navigate('/coach-zoeken')}
        className="mt-3 w-full text-center text-sm text-muted"
      >
        Nu niet
      </button>
    </div>
  )
}
