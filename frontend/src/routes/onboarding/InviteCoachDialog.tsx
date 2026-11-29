import { useEffect, useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

// Figma 4.15 "Coach uitnodigen" (node 186:1469) — bottom sheet over 4.1.
export function InviteCoachDialog({ onClose }: { onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [firstName, setFirstName] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    apiFetch<{ url: string }>('/athlete-invites/me').then((res) => setUrl(res.url))
    apiFetch<{ user: { name: string } | null }>('/auth/me').then((res) => {
      setFirstName(res.user?.name.split(' ')[0] ?? '')
    })
  }, [])

  const ready = url !== null
  const fullLink = url ? `coachatleet.app${url}` : ''

  return (
    <Dialog onClose={onClose}>
      <h2 className="font-heading text-xl font-bold text-ink">Staat je coach er niet in?</h2>
      <p className="mt-2 text-sm text-muted">
        Stuur hem een link. Zodra hij een account maakt, zijn jullie automatisch gekoppeld.
      </p>

      <div className="mt-4 min-h-[60px] rounded-lg bg-subtle p-4">
        {ready && (
          <>
            <p className="font-semibold text-ink">{fullLink}</p>
            <p className="mt-1 text-xs text-muted">Persoonlijke uitnodiging van {firstName}</p>
          </>
        )}
      </div>

      <Button
        variant="primary"
        className="mt-4 w-full"
        disabled={!ready}
        onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`https://${fullLink}`)}`, '_blank')}
      >
        Delen via WhatsApp
      </Button>
      <Button
        variant="outline"
        className="mt-3 w-full"
        disabled={!ready}
        onClick={async () => {
          await navigator.clipboard.writeText(`https://${fullLink}`)
          setCopied(true)
        }}
      >
        {copied ? 'Gekopieerd!' : 'Kopieer link'}
      </Button>
    </Dialog>
  )
}
