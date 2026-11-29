import type { ReactNode } from 'react'

// Niet als los component in de Figma-bibliotheek gevonden — afgeleid uit 3.6 Chat met
// atleet. Varianten "mine"/"other" gebouwd; "system" (audit-regel bij schema-wijziging
// vanuit chat) en video-bijlagen zijn in Figma gezien maar nog niet geïmplementeerd
// (vereisen resp. server-side gegenereerde berichten en bestandsopslag — buiten scope
// van dit scherm alleen).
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
