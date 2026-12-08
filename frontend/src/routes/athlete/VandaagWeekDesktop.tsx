import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { openChatWith } from '../../lib/chat'
import { DAY_NAMES, isoWeekKey, startOfIsoWeek, toDateKey } from '../../lib/isoWeek'
import { AfrondenExtendedDialog } from './AfrondenExtendedDialog'
import { SignOffDialog } from './SignOffDialog'
import { ComplaintVoorafDialog } from './ComplaintVoorafDialog'

type Status = 'gedaan' | 'deels' | 'gestopt' | 'niet_gedaan'
const STATUS_OPTIONS: Array<{ value: Status; label: string }> = [
  { value: 'gedaan', label: 'Gedaan' },
  { value: 'deels', label: 'Deels' },
  { value: 'gestopt', label: 'Gestopt' },
  { value: 'niet_gedaan', label: 'Niet gedaan' },
]

interface WeekTraining {
  id: number
  title: string
  date: string
  status: 'gepubliceerd' | 'afgelast'
  completionStatus: string | null
}
interface ChatPreview {
  chatId: number
  otherUserId: number
  otherUserName: string
  lastMessage: string | null
  lastMessageAt: string | null
  lastMessageFromMe: boolean | null
}
interface SchemaRowData {
  schemaRowId: number
  seriesLabel: string | null
  volume: string | null
  intensity: string | null
  rest: string | null
}
interface ExerciseData {
  name: string
  rows: SchemaRowData[]
}
interface BlockData {
  title: string
  blockType: string
  subtitle: string | null
  exercises: ExerciseData[]
  reconciledNote: string | null
}
interface TrainingDetail {
  id: number
  title: string
  date: string
  time: string | null
  endTimeEstimate: string | null
  location: string | null
  isCompetition: boolean
  coachId: number
  expectedEffort: number | null
  blocks: BlockData[]
}

const WEEK_STATUS_TAG: Record<string, { label: string; variant: 'accent' | 'success' | 'neutral' }> = {
  gedaan: { label: 'Gedaan', variant: 'success' },
  deels: { label: 'Deels', variant: 'accent' },
  gestopt: { label: 'Gestopt', variant: 'accent' },
  afgemeld: { label: 'Afgemeld', variant: 'neutral' },
}

// 9.6 "Vandaag en week" (node 193:1556): de laptop/web-variant combineert /vandaag, /week
// en de "snelle" Afronden-stap (status + RPE) in 1 pagina i.p.v. 3 aparte mobiele routes —
// alleen voor de "voor/na de training"-staat, zie Vandaag.tsx. 9.8 "Afronden – uitgebreid"
// (node 204:2178) voegt hier de uitgebreide velden (tijden/opmerking/klacht) toe als
// dialoog i.p.v. mobiel's 4-staps-wizard: status/zwaarte blijven in dit paneel, zoals
// Figma's "Opslaan ⟶ 9.6" al laat zien (sluit de dialoog, geen eigen "verzonden"-pagina).
export function VandaagWeekDesktop({
  training,
  navigate,
  onSubmitted,
}: {
  training: TrainingDetail
  navigate: ReturnType<typeof useNavigate>
  onSubmitted: () => void
}) {
  const [week, setWeek] = useState<WeekTraining[]>([])
  const [chat, setChat] = useState<ChatPreview | null>(null)
  const [status, setStatus] = useState<Status>('gedaan')
  const [effort, setEffort] = useState<number | null>(training.expectedEffort)
  const [saving, setSaving] = useState(false)
  const [sent, setSent] = useState(false)
  const [showExtended, setShowExtended] = useState(false)
  const [showSignOff, setShowSignOff] = useState(false)
  const [showComplaintVooraf, setShowComplaintVooraf] = useState(false)

  useEffect(() => {
    apiFetch<{ trainings: WeekTraining[] }>(`/athlete/trainings?week=${isoWeekKey(new Date())}`).then((res) => setWeek(res.trainings))
    apiFetch<{ chats: ChatPreview[] }>('/chats').then((res) => setChat(res.chats[0] ?? null))
  }, [])

  async function submit() {
    setSaving(true)
    try {
      await apiFetch('/completions', {
        method: 'POST',
        body: JSON.stringify({ training_id: training.id, status, perceived_effort: effort }),
      })
      setSent(true)
      onSubmitted()
    } finally {
      setSaving(false)
    }
  }

  const monday = startOfIsoWeek(new Date())
  const todayKey = toDateKey(new Date())
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    const dateStr = toDateKey(d)
    return { label: `${DAY_NAMES[i]} ${d.getDate()}`, dateStr, training: week.find((t) => t.date === dateStr) }
  })

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">Vandaag · {new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="font-heading text-[28px] font-bold">{training.title}</h1>
        </div>
        <span className="rounded-full bg-subtle px-3 py-2 text-[13px] font-semibold text-ink-2">
          {training.time?.slice(0, 5) ?? '—'}–{training.endTimeEstimate?.slice(0, 5) ?? '—'}
        </span>
        {training.location && <span className="rounded-full bg-subtle px-3 py-2 text-[13px] font-semibold text-ink-2">{training.location}</span>}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex w-[300px] shrink-0 flex-col gap-2.5 rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Deze week</p>
          {days.map((d) => (
            <div key={d.dateStr} className={`flex items-center gap-2.5 py-[11px] ${d.dateStr !== days[0].dateStr ? 'border-t border-divider' : ''}`}>
              <span className="w-10 text-xs font-bold text-muted">{d.label}</span>
              {d.training ? (
                <>
                  <span className="flex-1 text-[13px] font-semibold">{d.training.title}</span>
                  <Tag
                    label={d.dateStr === todayKey ? 'Vandaag' : WEEK_STATUS_TAG[d.training.completionStatus ?? '']?.label ?? 'Gepland'}
                    variant={d.dateStr === todayKey ? 'accent' : WEEK_STATUS_TAG[d.training.completionStatus ?? '']?.variant ?? 'neutral'}
                  />
                </>
              ) : (
                <span className="flex-1 text-[13px] text-muted">Rust</span>
              )}
            </div>
          ))}
          <button type="button" onClick={() => navigate('/week/eerder')} className="flex items-center gap-1.5 pt-3 text-[13px] font-bold text-accent">
            Eerdere trainingen ›
          </button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Schema</p>
          {training.blocks.map((block, i) => (
            <div key={i}>
              <p className="text-[13px] text-ink-2">
                {block.title}
                {block.subtitle ? ` · ${block.subtitle}` : ''}
              </p>
              <div className="mt-1 overflow-hidden rounded-[10px] border border-line">
                {block.exercises.flatMap((ex) =>
                  ex.rows.map((row, ri) => (
                    <div key={`${i}-${ri}`} className="flex items-center gap-2 border-t border-divider px-3 py-[7px] text-[13px] first:border-t-0">
                      <span className="flex-1 font-semibold">{ri === 0 ? ex.name : row.seriesLabel}</span>
                      <span className="w-14 text-right text-muted">{row.volume}</span>
                      <span className="w-[72px] text-right font-bold">{row.intensity}</span>
                      <span className="w-[52px] text-right text-muted-2">{row.rest}</span>
                    </div>
                  )),
                )}
              </div>
              {block.reconciledNote && <p className="mt-2 rounded-[10px] bg-success-soft px-3 py-2.5 text-[13px] font-semibold text-success-text">{block.reconciledNote}</p>}
            </div>
          ))}
        </div>

        <div className="flex w-[380px] shrink-0 flex-col gap-4 overflow-y-auto">
          {!training.isCompetition ? (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card px-[18px] py-4">
              <p className="font-heading text-base font-bold">Na de training</p>
              {sent ? (
                <p className="text-sm text-success-text">Verstuurd naar je coach.</p>
              ) : (
                <>
                  <p className="text-[13px] font-bold text-muted">Hoe ging het?</p>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setStatus(opt.value)
                          if (opt.value !== 'gedaan') setShowExtended(true)
                        }}
                        className={`rounded-full px-3 py-[7px] text-xs font-semibold ${status === opt.value ? 'bg-ink text-white' : 'bg-chip text-ink'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[13px] font-bold text-muted">Zwaarte</p>
                  <div className="flex gap-1">
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setEffort(n)}
                        className={`h-8 flex-1 rounded-lg text-xs font-bold ${
                          effort === n ? 'bg-accent text-white' : 'border border-line bg-bg text-muted-2'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  {training.expectedEffort !== null && (
                    <p className="text-xs font-semibold text-accent-text">Voorgesteld: {training.expectedEffort}, zoals je coach verwachtte</p>
                  )}
                  <Button
                    variant="primary"
                    className="w-full"
                    disabled={saving || effort === null}
                    onClick={() => (status === 'gedaan' ? submit() : setShowExtended(true))}
                  >
                    {status === 'gedaan' ? 'Versturen naar coach' : 'Details invullen'}
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => setShowSignOff(true)}>
                    Afmelden of klacht melden
                  </Button>
                  <button
                    type="button"
                    onClick={() => setShowComplaintVooraf(true)}
                    className="flex min-h-9 items-center gap-1.5 text-[13px] font-bold text-accent"
                  >
                    Klacht melden zonder af te melden ›
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-card px-[18px] py-4">
              <p className="font-heading text-base font-bold">Wedstrijd</p>
              <Button variant="primary" className="w-full" onClick={() => navigate(`/wedstrijd/afronden/${training.id}`)}>
                Wedstrijd afronden
              </Button>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col gap-2 rounded-2xl border border-line bg-card px-[18px] py-4">
            <p className="font-heading text-base font-bold">{chat ? `Chat met ${chat.otherUserName.split(' ')[0]}` : 'Chat'}</p>
            {chat?.lastMessage && (
              <div className="flex flex-col gap-1 rounded-[14px] border border-line bg-bg px-3 py-2.5 text-[13px]">
                <p>{chat.lastMessage}</p>
                <p className="text-[11px] text-muted">
                  {chat.lastMessageFromMe ? 'Jij' : chat.otherUserName.split(' ')[0]} ·{' '}
                  {chat.lastMessageAt && new Date(chat.lastMessageAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => chat && openChatWith(chat.otherUserId, navigate)}
              className="flex items-center gap-1.5 text-[13px] font-bold text-accent"
            >
              Open chat ›
            </button>
          </div>
        </div>
      </div>

      {showExtended && (
        <AfrondenExtendedDialog
          trainingId={training.id}
          status={status}
          effort={effort}
          blocks={training.blocks}
          onClose={() => setShowExtended(false)}
          onSubmitted={(finalStatus) => {
            setStatus(finalStatus)
            setShowExtended(false)
            setSent(true)
            onSubmitted()
          }}
        />
      )}
      {showSignOff && (
        <SignOffDialog
          trainingId={training.id}
          onClose={() => setShowSignOff(false)}
          onSignedOff={() => {
            setShowSignOff(false)
            onSubmitted()
          }}
          onOpenComplaint={() => setShowComplaintVooraf(true)}
        />
      )}
      {showComplaintVooraf && (
        <ComplaintVoorafDialog trainingId={training.id} trainingTime={training.time} onClose={() => setShowComplaintVooraf(false)} />
      )}
    </div>
  )
}
