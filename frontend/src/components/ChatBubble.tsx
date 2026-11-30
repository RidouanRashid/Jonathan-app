import type { ReactNode } from 'react'

// Niet als los component in de Figma-bibliotheek gevonden — afgeleid uit 3.6 Chat met
// atleet / 5.8 Chat met coach. Varianten "mine"/"other" gebouwd; video-bijlagen zijn in
// Figma gezien maar nog niet geïmplementeerd (vereist bestandsopslag — buiten scope).
// De "system"-regel (audit bij schema-wijziging vanuit chat) is ook nog niet gebouwd:
// er is geen duidelijk gespecificeerd triggerpunt (welke wijzigingen precies, welke
// exacte tekst) om dit betrouwbaar automatisch te genereren zonder te verzinnen.
interface ChatBubbleProps {
  variant: 'mine' | 'other'
  time: string
  children: ReactNode
}

export function ChatBubble({ variant, time, children }: ChatBubbleProps) {
  const mine = variant === 'mine'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2 ${
          mine ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
        }`}
      >
        <div className="text-sm">{children}</div>
        <p className={`mt-1 text-right text-[11px] ${mine ? 'text-on-dark-muted' : 'text-muted'}`}>{time}</p>
      </div>
    </div>
  )
}

interface ChatTrainingCardProps {
  mine: boolean
  title: string
  date: string
  completionStatus: string | null
  perceivedEffort: number | null
  onClick: () => void
}

const STATUS_LABEL: Record<string, string> = {
  gedaan: 'gedaan', deels: 'deels', gestopt: 'gestopt', niet_gedaan: 'niet gedaan', afgemeld: 'afgemeld',
}

// 5.8/3.6 trainingkaartje-in-bubbel: icoon + titel + meta (datum · status · zwaarte) +
// chevron, tappable naar 4.8 Training terugkijken. Eigen, iets donkerdere achtergrond
// bovenop de bubbel-achtergrond (ink-2 op ink voor "mine", subtle op wit voor "other").
export function ChatTrainingCard({ mine, title, date, completionStatus, perceivedEffort, onClick }: ChatTrainingCardProps) {
  const meta = [
    new Date(date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }),
    completionStatus ? STATUS_LABEL[completionStatus] ?? completionStatus : null,
    perceivedEffort !== null ? `zwaarte ${perceivedEffort}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <button
      type="button"
      onClick={onClick}
      className={`mb-1 flex w-full items-center gap-2 rounded-lg p-2 text-left ${mine ? 'bg-ink-2' : 'bg-subtle'}`}
    >
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded bg-accent text-xs" aria-hidden="true">
        🏃
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{title}</span>
        <span className={`block truncate text-xs ${mine ? 'text-on-dark-muted' : 'text-muted'}`}>{meta}</span>
      </span>
      <span aria-hidden="true">›</span>
    </button>
  )
}
