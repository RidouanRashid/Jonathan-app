import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface GroupDetail {
  id: number
  name: string
  reminderEnabled: boolean
  complaintNotifyEnabled: boolean
  members: Array<{ id: number; name: string; discipline: string | null }>
}

// 8.24 "Groep beheren & uitnodigen" (node 203:3015): Figma legt "Groep beheren" (3.10) en
// "Atleten uitnodigen" (3.12) — op mobiel 2 losse routes — hier naast elkaar neer als 1
// gecombineerde desktop-pagina (InviteAthletes.tsx redirect't hiernaartoe op desktop, zie
// aldaar). Figma's "Direct in Sprintgroep"-schakelaar, "De link werkt 7 dagen"-tekst en
// "Link intrekken"-knop zijn niet gebouwd: `GroupController::joinLink()` maakt een
// permanente link zonder vervaldatum en zonder revoke-mogelijkheid, en instant-accept is
// altijd aan (geen los veld om uit te zetten) — die Figma-teksten zouden feitelijk onjuist
// zijn over het bestaande gedrag.
export function GroupManageDesktop({
  id,
  group,
  onSaved,
  navigate,
}: {
  id: string
  group: GroupDetail
  onSaved: (fields: { name: string; reminderEnabled: boolean; complaintNotifyEnabled: boolean }) => Promise<void>
  navigate: ReturnType<typeof useNavigate>
}) {
  const [name, setName] = useState(group.name)
  const [reminderEnabled, setReminderEnabled] = useState(group.reminderEnabled)
  const [complaintNotifyEnabled, setComplaintNotifyEnabled] = useState(group.complaintNotifyEnabled)
  const [saving, setSaving] = useState(false)
  const [members, setMembers] = useState(group.members)
  const [link, setLink] = useState<string | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    apiFetch<{ url: string }>(`/groups/${id}/join-link`).then(async (res) => {
      setLink(res.url)
      setQr(await QRCode.toDataURL(`https://coachatleet.app${res.url}`, { width: 176, margin: 1 }))
    })
  }, [id])

  async function removeMember(athleteId: number) {
    await apiFetch(`/groups/${id}/members/${athleteId}`, { method: 'DELETE' })
    setMembers((m) => m.filter((x) => x.id !== athleteId))
  }

  async function save() {
    if (name.trim() === '') return
    setSaving(true)
    try {
      await onSaved({ name, reminderEnabled, complaintNotifyEnabled })
    } finally {
      setSaving(false)
    }
  }

  const fullLink = link ? `coachatleet.app${link}` : ''

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">{members.length} atleten</p>
          <h1 className="font-heading text-[28px] font-bold">{group.name || 'Groep beheren'}</h1>
        </div>
        <Button variant="primary" disabled={saving || name.trim() === ''} onClick={save}>
          Opslaan
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex w-[420px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-2">Naam van de groep</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="h-12 rounded-xl border border-line bg-white px-3.5 text-[15px]" />
          </label>

          <p className="text-xs font-bold uppercase tracking-wide text-muted">Leden ({members.length})</p>
          <div className="flex flex-col divide-y divide-divider rounded-xl border border-line">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between px-3 py-2.5">
                <span className="text-sm font-semibold">{m.name}</span>
                <button type="button" onClick={() => removeMember(m.id)} aria-label="Verwijderen" className="text-muted">
                  ✕
                </button>
              </div>
            ))}
          </div>

          <button type="button" onClick={() => navigate('/groep/nieuw')} className="w-full rounded-xl border border-dashed border-border py-2.5 text-sm font-semibold">
            + Nieuwe groep
          </button>

          <div className="rounded-xl bg-bg px-3.5 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Standaard voor deze groep</p>
            <label className="flex items-center justify-between py-2">
              <span>
                <span className="block text-sm">Herinnering afronden</span>
                <span className="block text-xs text-muted">Om 21:00 als iemand nog niet heeft ingevuld</span>
              </span>
              <input type="checkbox" checked={reminderEnabled} onChange={(e) => setReminderEnabled(e.target.checked)} className="h-5 w-5 accent-ink" />
            </label>
            <label className="flex items-center justify-between py-2">
              <span>
                <span className="block text-sm">Melding bij klacht</span>
                <span className="block text-xs text-muted">Direct een pushmelding</span>
              </span>
              <input type="checkbox" checked={complaintNotifyEnabled} onChange={(e) => setComplaintNotifyEnabled(e.target.checked)} className="h-5 w-5 accent-ink" />
            </label>
          </div>
        </div>

        <div className="flex w-[420px] shrink-0 flex-col items-center gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="w-full font-heading text-base font-bold">Uitnodigen</p>
          {qr && <img src={qr} alt="QR-code om te scannen" width={176} height={176} className="rounded-xl border border-line" />}
          <p className="text-center text-[13px] text-muted-2">Laat atleten de code scannen met hun camera, of deel de link.</p>
          <div className="flex w-full gap-2.5">
            <div className="flex h-11 flex-1 items-center rounded-xl border border-line bg-bg px-3.5 text-sm font-semibold">{fullLink || '…'}</div>
            <Button
              variant="primary"
              disabled={!link}
              onClick={async () => {
                await navigator.clipboard.writeText(`https://${fullLink}`)
                setCopied(true)
              }}
            >
              {copied ? 'Gekopieerd!' : 'Link kopiëren'}
            </Button>
          </div>
          <p className="text-[13px] text-muted-2">Wie via deze link of QR-code komt, staat direct in de groep. Je hoeft niets te accepteren.</p>
          <Button variant="outline" className="w-full" disabled={!link} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`https://${fullLink}`)}`, '_blank')}>
            Delen via WhatsApp
          </Button>
        </div>
      </div>
    </div>
  )
}
