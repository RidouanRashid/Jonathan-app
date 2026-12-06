import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { InputField } from '../components/InputField'
import { apiFetch } from '../lib/api'

interface AthleteGroup {
  groupId: number | null
  groupName: string
  athletes: Array<{ id: number }>
}

// 8.26/9.24 "Account verwijderen" (nodes 203:3445 en 206:3630): gecentreerde kaart i.p.v.
// Figma's modaal venster over Profiel heen, zelfde patroon als elk ander modaal scherm in
// deze retrofit. De "Gevolgen"-lijst (alleen bij coaches, Figma toont 'm niet bij de
// atleet-variant 9.24) gebruikt echte aantallen via de al-bestaande `GET /athletes` i.p.v.
// Figma's verzonnen voorbeeldgetallen (7 atleten/3 groepen/12 trainingen). Figma's "Spijt?
// Log binnen 7 dagen in om het terug te draaien" is in beide varianten niet gebouwd:
// `deletion_requested_at` wordt nergens in de backend gelezen of teruggedraaid bij inloggen
// — die herstelfunctie bestaat niet, dus die tekst zou feitelijk onjuist zijn.
export function AccountDeleteDesktop({
  isCoach,
  onConfirm,
  navigate,
}: {
  isCoach: boolean
  onConfirm: (confirmation: string) => Promise<void>
  navigate: ReturnType<typeof useNavigate>
}) {
  const [confirmation, setConfirmation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [athleteCount, setAthleteCount] = useState<number | null>(null)
  const [groupCount, setGroupCount] = useState<number | null>(null)

  useEffect(() => {
    if (!isCoach) return
    apiFetch<{ groups: AthleteGroup[] }>('/athletes').then((res) => {
      setAthleteCount(res.groups.reduce((n, g) => n + g.athletes.length, 0))
      setGroupCount(res.groups.filter((g) => g.groupId !== null).length)
    })
  }, [isCoach])

  async function confirm() {
    setSaving(true)
    setError(null)
    try {
      await onConfirm(confirmation)
    } catch {
      setError('Typ precies VERWIJDER om te bevestigen.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
      <div className="flex w-[500px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
        <h1 className="font-heading text-[22px] font-bold">Account verwijderen?</h1>
        <p className="text-sm text-muted-2">
          Al je trainingen, klachten, PR&apos;s en berichten worden binnen 30 dagen gewist. Dit kun je niet ongedaan maken.
        </p>

        {isCoach && athleteCount !== null && groupCount !== null && (
          <div className="flex flex-col divide-y divide-divider rounded-xl border border-line">
            <div className="px-3 py-2.5">
              <p className="text-sm font-semibold">{athleteCount} atleten worden ontkoppeld</p>
              <p className="text-xs text-muted">Ze krijgen hun eigen afrondingen en PR&apos;s te behouden</p>
            </div>
            <div className="px-3 py-2.5">
              <p className="text-sm font-semibold">{groupCount} groepen en je geplande trainingen verdwijnen</p>
            </div>
          </div>
        )}

        <p className="rounded-xl bg-subtle p-3 text-xs text-muted">Tip: download eerst je gegevens als je ze wilt bewaren.</p>

        <InputField label='Typ "VERWIJDER" om te bevestigen' value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="VERWIJDER" state="focus" />
        {error && <p className="text-sm text-accent">{error}</p>}

        <div className="mt-1 flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => navigate(-1)}>
            Annuleren
          </Button>
          <Button variant="primary" className="flex-1 !bg-danger" disabled={saving || confirmation !== 'VERWIJDER'} onClick={confirm}>
            Definitief verwijderen
          </Button>
        </div>
      </div>
    </div>
  )
}
