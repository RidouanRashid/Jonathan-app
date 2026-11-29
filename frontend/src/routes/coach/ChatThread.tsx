import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { ChatBubble } from '../../components/ChatBubble'
import { apiFetch } from '../../lib/api'

interface Message {
  id: number
  senderId: number
  mine: boolean
  body: string
  trainingId: number | null
  trainingTitle: string | null
  createdAt: string
}

const QUICK_REPLIES = ['👍 Goed gedaan', 'Rust goed uit', 'Bel me even']

// Figma 3.6 "Chat met atleet" (node 133:850). Polling elke 5s, zoals de opdracht vraagt
// (geen websockets).
export function ChatThread() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [otherUserName, setOtherUserName] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    const load = () =>
      apiFetch<{ otherUserName: string | null; messages: Message[] }>(`/chats/${id}/messages`).then((res) => {
        if (cancelled) return
        setMessages(res.messages)
        if (res.otherUserName) setOtherUserName(res.otherUserName)
      })
    load()
    const interval = setInterval(load, 5000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function send(body: string) {
    if (!body.trim()) return
    await apiFetch(`/chats/${id}/messages`, { method: 'POST', body: JSON.stringify({ body }) })
    setDraft('')
    const res = await apiFetch<{ messages: Message[] }>(`/chats/${id}/messages`)
    setMessages(res.messages)
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <div className="px-6">
        <TopBar title={otherUserName} onBack={() => navigate(-1)} />
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-6 pb-4">
        {messages.map((m) => (
          <ChatBubble key={m.id} variant={m.mine ? 'mine' : 'other'} time={new Date(m.createdAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}>
            {m.trainingTitle && (
              <div className="mb-1 rounded bg-black/5 px-2 py-1 text-xs font-semibold">🏃 {m.trainingTitle}</div>
            )}
            {m.body}
          </ChatBubble>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line bg-card px-4 py-3">
        <div className="mb-2 flex gap-2 overflow-x-auto">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => send(reply)}
              className="shrink-0 rounded-full bg-subtle px-3 py-1 text-xs"
            >
              {reply}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send(draft)}
            placeholder="Typ een bericht…"
            className="h-11 flex-1 rounded-full border border-line bg-white px-4 text-sm"
          />
          <button
            type="button"
            onClick={() => send(draft)}
            aria-label="Versturen"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  )
}
