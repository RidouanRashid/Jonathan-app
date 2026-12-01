import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { Scale } from '../../components/Scale'
import { Button } from '../../components/Button'
import { BodyMap, type BodyPoint } from '../../components/BodyMap'
import { SchemaRow } from '../../components/SchemaRow'
import { apiFetch } from '../../lib/api'
import { queueCompletion, isNetworkFailure } from '../../lib/offlineQueue'

type Status = 'gedaan' | 'deels' | 'gestopt' | 'niet_gedaan'
type Step = 'kies' | 'hoe_ging_het' | 'klachten' | 'resultaten' | 'versturen' | 'verzonden'

const STATUS_OPTIONS: Array<{ value: Status; label: string; subtext: string }> = [
  { value: 'gedaan', label: 'Gedaan', subtext: 'Alles volgens schema' },
  { value: 'deels', label: 'Deels', subtext: 'Niet alles, of aangepast' },
  { value: 'gestopt', label: 'Gestopt', subtext: 'Door pijn of een klacht' },
  { value: 'niet_gedaan', label: 'Niet gedaan', subtext: 'Niet getraind' },
]
const KIND_OPTIONS = [
  { value: 'plotseling', label: 'Plotseling' },
  { value: 'stijfheid', label: 'Stijfheid' },
  { value: 'kramp', label: 'Kramp' },
  { value: 'zeurend', label: 'Zeurend' },
  { value: 'oude_blessure', label: 'Oude blessure' },
  { value: 'weet_niet', label: 'Weet ik niet' },
]
const STEP_NAMES: Record<Step, string> = { kies: '', hoe_ging_het: 'Hoe ging het', klachten: 'Klacht', resultaten: 'Tijden (optioneel)', versturen: 'Versturen', verzonden: '' }
const STEP_ORDER: Step[] = ['hoe_ging_het', 'klachten', 'resultaten', 'versturen']

// 5.4/5.5 "Inspreken": de Web Speech API heeft geen officiële TS-definitie en bestaat alleen
// (nog) als `webkitSpeechRecognition` in Chrome/Edge — op niet-ondersteunde browsers (Firefox,
// desktop Safari) blijft de knop gewoon weg en is platte tekst-invoer de bestaande fallback.
interface MinimalSpeechRecognition {
  lang: string
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
}

function getSpeechRecognition(): (new () => MinimalSpeechRecognition) | null {
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => MinimalSpeechRecognition) | null
}

interface SchemaRowInfo {
  schemaRowId: number
  seriesLabel: string | null
  volume: string | null
  intensity: string | null
  rest: string | null
}
interface ExerciseInfo {
  id: number
  name: string
  rows: SchemaRowInfo[]
}
interface BlockInfo {
  id: number
  title: string
  exercises: ExerciseInfo[]
}
interface TrainingInfo {
  id: number
  title: string
  date: string
  expectedEffort: number | null
  coachName: string | null
  blocks: BlockInfo[]
}
interface ComplaintPoint extends BodyPoint {
  painLevel: number | null
}

// Figma 5.1-5.6 "Afronden" — de belangrijkste flow van de app ("zo lui mogelijk", zie
// CLAUDE.md): 1 tik bij "Gedaan", of de volledige 4-staps-wizard bij Deels/Gestopt/Niet
// gedaan. Eén component met interne stappen i.p.v. aparte routes, zodat gedeelde state
// (status/RPE/klachten/resultaten) niet via de router hoeft rond te reizen.
export function Afronden() {
  const { trainingId } = useParams()
  const navigate = useNavigate()
  const [training, setTraining] = useState<TrainingInfo | null>(null)
  const [step, setStep] = useState<Step>('kies')
  const [status, setStatus] = useState<Status>('gedaan')
  const [effort, setEffort] = useState<number | null>(null)
  const [effortNote, setEffortNote] = useState('')
  const [points, setPoints] = useState<ComplaintPoint[]>([])
  const [kind, setKind] = useState<string | null>(null)
  const [results, setResults] = useState<Record<number, string>>({})
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [lastComplaint, setLastComplaint] = useState<(ComplaintPoint & { kind: string | null; createdAt: string }) | null>(null)
  const [listening, setListening] = useState(false)

  function inspreken() {
    const Recognition = getSpeechRecognition()
    if (!Recognition || !training) return
    const recognition = new Recognition()
    recognition.lang = 'nl-NL'
    recognition.interimResults = false
    setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      const rows = training.blocks.flatMap((b) => b.exercises.flatMap((ex) => ex.rows))
      const spoken = transcript.split(',').map((s) => s.trim()).filter(Boolean)
      setResults((prev) => {
        const next = { ...prev }
        spoken.forEach((value, i) => {
          if (rows[i]) next[rows[i].schemaRowId] = value
        })
        return next
      })
    }
    recognition.start()
  }

  useEffect(() => {
    apiFetch<{ complaint: (ComplaintPoint & { kind: string | null; createdAt: string }) | null }>('/complaints/latest').then((res) =>
      setLastComplaint(res.complaint),
    )
  }, [])

  useEffect(() => {
    apiFetch<TrainingInfo>(`/athlete/trainings/${trainingId}`).then((t) => {
      setTraining(t)
      if (t.expectedEffort !== null) setEffort(t.expectedEffort)
      const initial: Record<number, string> = {}
      for (const b of t.blocks) for (const ex of b.exercises) for (const r of ex.rows) initial[r.schemaRowId] = r.intensity ?? ''
      setResults(initial)
    })
  }, [trainingId])

  function selectStatus(value: Status) {
    setStatus(value)
    if (value !== 'gedaan') setStep('hoe_ging_het')
  }

  async function submit() {
    setSaving(true)
    const completionPayload = {
      training_id: Number(trainingId),
      status,
      perceived_effort: effort,
      note: [effortNote, note].filter(Boolean).join(' — ') || undefined,
      results: Object.entries(results)
        .filter(([, v]) => v !== '')
        .map(([schema_row_id, result_value]) => ({ schema_row_id: Number(schema_row_id), result_value })),
    }
    const complaintPayloads = points
      .filter((p) => p.painLevel !== null)
      .map((p) => ({
        context: 'na_afloop',
        training_id: Number(trainingId),
        body_location: p.bodyLocation,
        side: p.side,
        pain_level: p.painLevel,
        kind,
      }))

    try {
      await apiFetch('/completions', { method: 'POST', body: JSON.stringify(completionPayload) })
      for (const payload of complaintPayloads) {
        await apiFetch('/complaints', { method: 'POST', body: JSON.stringify(payload) })
      }
      setStep('verzonden')
    } catch (error) {
      if (!isNetworkFailure(error)) throw error
      // 4.13/5.17 "zonder internet": geen verbinding, geen harde fout — lokaal bewaren en
      // automatisch versturen zodra de browser weer online is.
      queueCompletion({
        trainingId: Number(trainingId),
        trainingTitle: training!.title,
        statusLabel: STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status,
        perceivedEffort: effort,
        coachName: training!.coachName,
        payload: completionPayload,
        complaints: complaintPayloads,
      })
      navigate('/afronden/opgeslagen', {
        state: {
          trainingTitle: training!.title,
          statusLabel: STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status,
          perceivedEffort: effort,
          coachName: training!.coachName,
        },
      })
    } finally {
      setSaving(false)
    }
  }

  if (!training) return null

  if (step === 'kies') {
    return (
      <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
        <TopBar title="Training afronden" subtitle={`${training.title} · ${new Date(training.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}`} onBack={() => navigate(-1)} />
        <p className="mt-2 text-xs font-semibold text-muted">KLAAR IN 2 TIKKEN · ALLES VOLGENS SCHEMA</p>

        <p className="mt-4 text-sm font-semibold">Wat heb je gedaan?</p>
        <div className="mt-2 space-y-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => selectStatus(opt.value)}
              className={`block w-full rounded-lg p-3 text-left ${status === opt.value ? 'bg-ink text-white' : 'bg-card text-ink'}`}
            >
              <span className="block font-semibold">{opt.label}</span>
              <span className={`block text-xs ${status === opt.value ? 'text-white/70' : 'text-muted'}`}>{opt.subtext}</span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-sm font-semibold">Hoe zwaar was het?</p>
        <Scale value={effort} onChange={setEffort} fillMode="single" lowLabel="Heel licht" highLabel="Maximaal" />
        {training.expectedEffort !== null && (
          <p className="mt-1 text-xs text-accent-text">
            Voorgesteld: {training.expectedEffort}, zoals je coach verwachtte. Klopt het niet? Tik een ander cijfer.
          </p>
        )}

        <button type="button" onClick={() => setStep('resultaten')} className="mt-4 block text-sm font-semibold text-accent-text">
          Tijden of opmerking toevoegen (optioneel)
        </button>

        <Button variant="primary" className="mt-8 w-full" disabled={saving || effort === null} onClick={submit}>
          Versturen naar coach
        </Button>
      </div>
    )
  }

  if (step === 'verzonden') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
        <span className="flex h-18 w-18 items-center justify-center rounded-full bg-success-soft text-3xl" aria-hidden="true">✓</span>
        <p className="mt-4 font-heading text-xl font-bold">Verstuurd naar je coach</p>
        <p className="mt-1 text-sm text-muted">
          Je training staat op {STATUS_OPTIONS.find((o) => o.value === status)?.label}
          {points.length > 0 ? `. Je coach heeft een melding over je ${points[0].bodyLocation.toLowerCase()} gekregen.` : '.'}
        </p>

        <div className="mt-6 w-full rounded-lg bg-card p-4 text-left">
          <p className="mb-2 text-xs font-semibold text-muted">WAT GEBEURT ER NU?</p>
          <ul className="space-y-2 text-sm">
            {points.length > 0 && <li>Je coach ziet je klacht direct bovenaan zijn overzicht.</li>}
            <li>Komende trainingen kunnen worden aangepast; je krijgt dan een melding.</li>
            <li>De reactie van je coach komt in de chat.</li>
          </ul>
        </div>

        <button type="button" onClick={() => navigate(`/afronding/${trainingId}/wijzigen`)} className="mt-4 text-sm font-semibold text-accent-text">
          Afronding wijzigen
        </button>

        <Button variant="dark" className="mt-6 w-full" onClick={() => navigate('/vandaag')}>
          Terug naar Vandaag
        </Button>
      </div>
    )
  }

  const stepIndex = STEP_ORDER.indexOf(step)
  const next = () => setStep(STEP_ORDER[stepIndex + 1])
  // Bij status "gedaan" is de wizard alleen via de "resultaten"-kortere-weg-link vanaf 5.1
  // bereikt (hoe_ging_het/klachten zijn overgeslagen) — terug gaat dan direct naar 5.1.
  const prev = () => setStep(stepIndex === 0 || status === 'gedaan' ? 'kies' : STEP_ORDER[stepIndex - 1])

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Training afronden" subtitle={training.title} onBack={prev} />

      <div className="mt-2 flex gap-1">
        {STEP_ORDER.map((s, i) => (
          <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= stepIndex ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">
        Stap {stepIndex + 1} van 4 · {STEP_NAMES[step]}
      </p>

      {step === 'hoe_ging_het' && (
        <div className="mt-4">
          <p className="text-sm font-semibold">Wat heb je gedaan?</p>
          <div className="mt-2 space-y-2">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => (opt.value === 'gedaan' ? setStep('kies') : setStatus(opt.value))}
                className={`block w-full rounded-lg p-3 text-left ${status === opt.value ? 'bg-ink text-white' : 'bg-card text-ink'}`}
              >
                <span className="block font-semibold">{opt.label}</span>
                <span className={`block text-xs ${status === opt.value ? 'text-white/70' : 'text-muted'}`}>{opt.subtext}</span>
              </button>
            ))}
          </div>

          <p className="mt-6 text-sm font-semibold">Hoe zwaar was het?</p>
          <Scale value={effort} onChange={setEffort} fillMode="single" lowLabel="Heel licht" highLabel="Maximaal" />

          <label className="mt-4 block">
            <span className="text-xs font-semibold text-muted">Toelichting bij de zwaarte (optioneel)</span>
            <textarea
              value={effortNote}
              onChange={(e) => setEffortNote(e.target.value)}
              placeholder="bijv. Vanochtend 2 uur gezwommen, benen al moe"
              className="mt-1 h-20 w-full rounded-lg border border-line bg-white p-3 text-sm"
            />
          </label>

          <Button variant="primary" className="mt-8 w-full" onClick={next}>
            Volgende
          </Button>
        </div>
      )}

      {step === 'klachten' && (
        <div className="mt-4">
          {lastComplaint && points.length === 0 && (
            <div className="mb-4 rounded-lg bg-accent-soft p-3">
              <p className="font-semibold text-accent-text">Zelfde als vorige keer?</p>
              <p className="text-sm text-accent-text">
                {[
                  `${lastComplaint.bodyLocation}${lastComplaint.side !== 'n.v.t.' ? ` ${lastComplaint.side}` : ''}`,
                  lastComplaint.kind ? KIND_OPTIONS.find((k) => k.value === lastComplaint.kind)?.label ?? lastComplaint.kind : null,
                  new Date(lastComplaint.createdAt).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <Button
                variant="dark"
                className="mt-3 w-full"
                onClick={() => {
                  setPoints([{ bodyLocation: lastComplaint.bodyLocation, side: lastComplaint.side, painLevel: lastComplaint.painLevel }])
                  setKind(lastComplaint.kind ?? null)
                  setStep('resultaten')
                }}
              >
                Ja, zelfde
              </Button>
            </div>
          )}

          <p className="text-sm font-semibold">Tik waar je het voelt</p>
          <BodyMap onPick={(p) => setPoints((prev) => [...prev, { ...p, painLevel: null }])} />

          {points.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-muted">GEKOZEN PLEKKEN</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {points.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPoints((prev) => prev.filter((_, pi) => pi !== i))}
                    className="rounded-full bg-chip px-3 py-[7px] text-xs font-semibold"
                  >
                    {p.bodyLocation} {p.side !== 'n.v.t.' ? p.side : ''} ✕
                  </button>
                ))}
              </div>

              {points.map((p, i) => (
                <div key={i} className="mt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase text-muted">{p.bodyLocation} · hoeveel pijn?</p>
                    <p className="text-xs font-bold text-accent-text">{p.painLevel ?? '–'}/10</p>
                  </div>
                  <Scale
                    value={p.painLevel}
                    onChange={(v) => setPoints((prev) => prev.map((pt, pi) => (pi === i ? { ...pt, painLevel: v } : pt)))}
                    fillMode="fill"
                    lowLabel="Licht"
                    highLabel="Ondraaglijk"
                  />
                </div>
              ))}

              <p className="mt-4 text-sm font-semibold">Soort (mag je overslaan)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {KIND_OPTIONS.map((opt) => (
                  <Chip key={opt.value} label={opt.label} selected={kind === opt.value} onClick={() => setKind(kind === opt.value ? null : opt.value)} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex gap-2">
            <Button variant="outline" className="flex-1" onClick={prev}>
              Vorige
            </Button>
            <Button variant="primary" className="flex-1" onClick={next}>
              Volgende
            </Button>
          </div>
        </div>
      )}

      {step === 'resultaten' && (
        <div className="mt-4">
          <p className="rounded bg-subtle p-2 text-xs text-muted">Alles staat al op je doeltijd. Pas alleen aan wat anders was.</p>

          {getSpeechRecognition() && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={inspreken}
                disabled={listening}
                className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold ${
                  listening ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-card text-ink'
                }`}
              >
                <span aria-hidden="true">🎙️</span> {listening ? 'Luistert…' : 'Inspreken'}
              </button>
              <span className="text-xs text-muted">bijv. &quot;42 6, 42 9, gestopt&quot;</span>
            </div>
          )}

          {training.blocks.map((block) => (
            <div key={block.id} className="mt-4 rounded-lg bg-card p-3">
              <p className="font-semibold">{block.title}</p>
              {block.exercises.map((ex) => (
                <div key={ex.id} className="mt-2">
                  <SchemaRow role="kop" oefening={ex.name} volume="Volume" doel="Doel" rust="Gedaan" />
                  {ex.rows.map((row) => (
                    <div key={row.schemaRowId} className="flex items-center gap-2 border-t border-divider py-2 text-[13px]">
                      <span className="flex-1">{row.seriesLabel ?? ex.name}</span>
                      <span className="w-14 text-right text-muted">{row.volume}</span>
                      <span className="w-[72px] text-right font-semibold">{row.intensity}</span>
                      <input
                        value={results[row.schemaRowId] ?? ''}
                        onChange={(e) => setResults((prev) => ({ ...prev, [row.schemaRowId]: e.target.value }))}
                        placeholder="—"
                        className="w-16 rounded border border-line px-1 py-0.5 text-right text-success"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}

          <div className="mt-8 flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => { setResults({}); next() }}>
              Overslaan
            </Button>
            <Button variant="primary" className="flex-1" onClick={next}>
              Volgende
            </Button>
          </div>
        </div>
      )}

      {step === 'versturen' && (
        <div className="mt-4">
          <div className="divide-y divide-divider rounded-lg bg-card p-3 text-sm">
            <div className="flex justify-between py-2">
              <span className="text-muted">Status</span>
              <span className="font-semibold">{STATUS_OPTIONS.find((o) => o.value === status)?.label}</span>
            </div>
            {effort !== null && (
              <div className="flex justify-between py-2">
                <span className="text-muted">Zwaarte (sRPE)</span>
                <span className="font-semibold">{effort} / 10</span>
              </div>
            )}
            {training.blocks.map((block) => {
              const rows = block.exercises.flatMap((ex) => ex.rows)
              const filledIn = rows.filter((r) => (results[r.schemaRowId] ?? '') !== '').length
              if (rows.length === 0) return null
              return (
                <div key={block.id} className="flex justify-between py-2">
                  <span className="text-muted">{block.title}</span>
                  <span className="font-semibold">
                    {filledIn} van {rows.length} ingevuld
                  </span>
                </div>
              )
            })}
            {points.map((p, i) => (
              <div key={i} className="flex justify-between py-2 text-accent-text">
                <span>Klacht</span>
                <span className="font-semibold">
                  {p.bodyLocation} · {p.painLevel}/10 {kind ? `· ${KIND_OPTIONS.find((k) => k.value === kind)?.label}` : ''}
                </span>
              </div>
            ))}
          </div>

          <label className="mt-4 block">
            <span className="text-xs font-semibold text-muted">Opmerking voor je coach</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 h-20 w-full rounded-lg border-[1.5px] border-ink bg-white p-3 text-sm"
            />
          </label>

          <p className="mt-4 rounded-lg bg-bg p-3 text-xs text-muted">Alleen je coach ziet je klachtgegevens.</p>

          <div className="mt-6 flex gap-2">
            <Button variant="outline" className="flex-1" onClick={prev}>
              Vorige
            </Button>
            <Button variant="primary" className="flex-1" disabled={saving} onClick={submit}>
              Versturen naar coach
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
