import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { TopBar } from '../../components/TopBar'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'

// Figma 3.12 "Atleten uitnodigen" (node 185:1424). Instant-accept join-link + QR per groep
// (zie 2.15/3.10/3.11 — allemaal dezelfde route, optioneel met groepscontext). Op
// laptop/web hoort dit samen met 3.10 "Groep beheren" op 1 pagina (8.24): redirect naar
// /groep/:id/beheren, dat de 2 kolommen naast elkaar toont (GroupManageDesktop.tsx).
export function InviteAthletes() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [url, setUrl] = useState<string | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!id) return
    apiFetch<{ url: string }>(`/groups/${id}/join-link`).then(async (res) => {
      setUrl(res.url)
      setQr(await QRCode.toDataURL(`https://coachatleet.app${res.url}`, { width: 150, margin: 1 }))
    })
  }, [id])

  useEffect(() => {
    if (isDesktop && id) {
      navigate(`/groep/${id}/beheren`, { replace: true })
    }
  }, [isDesktop, id])

  if (isDesktop) return null

  const fullLink = url ? `coachatleet.app${url}` : ''

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Atleten uitnodigen" onBack={() => navigate(-1)} />

      {qr && (
        <div className="mt-4 flex flex-col items-center rounded-lg bg-card p-4">
          <img src={qr} alt="QR-code om te scannen" width={150} height={150} />
          <p className="mt-2 text-xs text-muted">Laat scannen op de baan</p>
        </div>
      )}

      <div className="mt-4 rounded-lg bg-subtle p-4">
        <p className="font-semibold">{fullLink || '…'}</p>
      </div>

      <p className="mt-3 text-xs text-muted">
        Wie via deze link of QR-code komt, staat direct in de groep. Je hoeft niets te accepteren.
      </p>

      <div className="mt-4 flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          disabled={!url}
          onClick={async () => {
            await navigator.clipboard.writeText(`https://${fullLink}`)
            setCopied(true)
          }}
        >
          {copied ? 'Gekopieerd!' : 'Kopieer'}
        </Button>
        <Button
          variant="primary"
          className="flex-1"
          disabled={!url}
          onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`https://${fullLink}`)}`, '_blank')}
        >
          Delen via WhatsApp
        </Button>
      </div>
    </div>
  )
}
