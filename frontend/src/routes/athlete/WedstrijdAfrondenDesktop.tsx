import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { InputField } from '../../components/InputField'
import { apiFetch } from '../../lib/api'

interface TrainingInfo {
  id: number
  title: string
  date: string
  location: string | null
}
type Round = 'serie' | 'halve_finale' | 'finale'
const ROUNDS: Array<{ value: Round; label: string }> = [
  { value: 'serie', label: 'Serie' },
  { value: 'halve_finale', label: 'Halve finale' },
  { value: 'finale', label: 'Finale' },
]

function parseNumeric(value: string): number | null {
  const match = value.replace(',', '.').match(/-?\d+(\.\d+)?/)
  return match ? parseFloat(match[0]) : null
}

// 9.20 "Wedstrijd invullen & nieuw PR" (node 205:2558): Figma toont dit als een modaal
// venster over 9.19 heen; hier als eigen pagina op dezelfde /wedstrijd/afronden/:trainingId
// route, consistent met 8.16. Figma's "Delen met je coaches"-schakelaar is niet gebouwd:
// POST /trainings/:id/competition kent geen share/notify-veld — een coach ziet resultaten
// van zijn eigen trainingen sowieso altijd, en "delen met een ANDERE coach" bestaat nergens
// als concept. In plaats daarvan staat hier "Elektronische tijd", de échte schakelaar die
// mobiel ook gebruikt. Figma's "Nieuw PR!"-banner staat hier pas na het opslaan (gevuld uit
// het antwoord van POST .../competition: isNewPr/previousValue/newValue) — een eerste PR
// voor een oefening heeft geen vorige waarde om vooraf tegen te vergelijken, dus alleen de
// server weet zeker of het een nieuw PR is. Zonder nieuw PR gaat het meteen terug naar Mijn
// PR's (9.19, zelfde pijl als Figma "Opslaan ⟶ 9.19"); mét nieuw PR eerst de bevestiging,
// dan een knop naar Mijn PR's — geen aparte /pr/nieuw-route nodig.
export function WedstrijdAfrondenDesktop({
  training,
  previousPr,
  navigate,
}: {
  training: TrainingInfo
  previousPr: string | null
  navigate: ReturnType<typeof useNavigate>
}) {
  const [resultValue, setResultValue] = useState('')
  const [round, setRound] = useState<Round>('serie')
  const [placing, setPlacing] = useState('')
  const [electronicTiming, setElectronicTiming] = useState(true)
  const [saving, setSaving] = useState(false)
  const [newPr, setNewPr] = useState<{ previousValue: string | null; newValue: string } | null>(null)

  const newNumeric = parseNumeric(resultValue)
  const prevNumeric = previousPr ? parseNumeric(previousPr) : null
  // Vooraf-hint: alleen mogelijk als er al een vorige PR is om tegen te vergelijken. Of
  // het écht een nieuw PR wordt (ook de allereerste keer, zonder vorige waarde) bepaalt
  // altijd de server — zie newPr hieronder, gevuld uit het antwoord van POST .../competition,
  // nooit uit deze client-side gok.
  const looksFaster = electronicTiming && newNumeric !== null && prevNumeric !== null && newNumeric < prevNumeric
  const delta = looksFaster && prevNumeric !== null && newNumeric !== null ? (prevNumeric - newNumeric).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null

  async function save() {
    setSaving(true)
    try {
      const res = await apiFetch<{ isNewPr: boolean; previousValue: string | null; newValue: string }>(`/trainings/${training.id}/competition`, {
        method: 'POST',
        body: JSON.stringify({
          result_value: resultValue.trim(),
          round,
          placing: placing.trim() || undefined,
          electronic_timing: electronicTiming,
        }),
      })
      if (res.isNewPr) {
        setNewPr({ previousValue: res.previousValue, newValue: res.newValue })
      } else {
        navigate('/prs')
      }
    } finally {
      setSaving(false)
    }
  }

  if (newPr) {
    const prevNum = newPr.previousValue ? parseNumeric(newPr.previousValue) : null
    const newNum = parseNumeric(newPr.newValue)
    const savedDelta = prevNum !== null && newNum !== null ? (prevNum - newNum).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null

    return (
      <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
        <div className="flex w-[540px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
          <div className="rounded-2xl bg-success-soft px-[18px] py-4 text-success-text">
            <p className="font-heading text-xl font-bold">🎉 Nieuw PR!</p>
            <p className="mt-1 text-2xl font-bold">{newPr.newValue}</p>
            {newPr.previousValue && savedDelta && (
              <p className="mt-1 text-sm">
                Je vorige PR was {newPr.previousValue}. Dat is {savedDelta} sneller.
              </p>
            )}
          </div>
          <Button variant="primary" className="w-full" onClick={() => navigate('/prs')}>
            Naar Mijn PR&apos;s
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
      <div className="flex w-[540px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
        <h1 className="font-heading text-[22px] font-bold">Wedstrijd invullen</h1>
        <p className="text-sm text-muted-2">
          {new Date(training.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })} · {training.title}
        </p>

        <div className="flex gap-2.5">
          <InputField label="Onderdeel" value={training.title} readOnly disabled className="opacity-70" />
          <InputField
            label="Tijd"
            value={resultValue}
            onChange={(e) => setResultValue(e.target.value)}
            placeholder="0,00"
            inputMode="decimal"
            state="focus"
          />
        </div>

        {looksFaster && previousPr && delta && (
          <div className="rounded-2xl bg-success-soft px-[18px] py-4 text-success-text">
            <p className="font-heading text-xl font-bold">🎉 Nieuw PR!</p>
            <p className="text-sm">
              Je vorige PR was {previousPr}. Dat is {delta} seconde sneller.
            </p>
          </div>
        )}

        <div className="flex overflow-hidden rounded-lg border border-line">
          {ROUNDS.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRound(r.value)}
              className={`flex-1 py-2 text-sm font-semibold ${round === r.value ? 'bg-ink text-white' : 'bg-card text-ink'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <InputField label="Plaats (optioneel)" value={placing} onChange={(e) => setPlacing(e.target.value)} placeholder="3e in serie 2" />

        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm font-semibold">Elektronische tijd</span>
            <span className="block text-xs text-muted">Handtijd telt niet als officieel PR</span>
          </span>
          <input type="checkbox" checked={electronicTiming} onChange={(e) => setElectronicTiming(e.target.checked)} className="h-5 w-5 accent-ink" />
        </label>

        <div className="mt-2 flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => navigate(-1)}>
            Annuleren
          </Button>
          <Button variant="primary" className="flex-1" disabled={saving || resultValue.trim() === ''} onClick={save}>
            Opslaan
          </Button>
        </div>
      </div>
    </div>
  )
}
