import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { ChatBubble, ChatTrainingCard } from '../../components/ChatBubble'
import { MeldenBlokkerenDialog } from '../../components/MeldenBlokkerenDialog'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../lib/AuthContext'

interface Message {
  id: number
  senderId: number
  mine: boolean
  body: string
  trainingId: number | null
  trainingTitle: string | null
  trainingDate: string | null
  completionStatus: string | null
  perceivedEffort: number | null
  createdAt: string
}
interface AttachedTraining {
  id: number
  title: string
}

const QUICK_REPLIES_COACH = ['👍 Goed gedaan', 'Rust goed uit', 'Bel me even']
const QUICK_REPLIES_ATHLETE = ['👍', 'Komt goed', 'Ik kom later', 'Bedankt!']

// Figma 3.6 "Chat met atleet" (coach, node 133:850) / 5.8 "Chat met coach" (atleet,
// node 147:1077) — zelfde component voor beide rollen (zie CLAUDE.md-onderzoek: de
// bubbel-stijlen zijn 1-op-1 herbruikbaar). Polling elke 5s (geen websockets).
export function ChatThread() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const [otherUserName, setOtherUserName] = useState('')
  const [clubName, setClubName] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [attached, setAttached] = useState<AttachedTraining | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const state = location.state as { attachedTraining?: AttachedTraining } | null
    if (state?.attachedTraining) {
      setAttached(state.attachedTraining)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state])

  useEffect(() => {
    let cancelled = false
    const load = () =>
      apiFetch<{ otherUserName: string | null; clubName: string | null; blocked: boolean; messages: Message[] }>(
        `/chats/${id}/messages`,
      ).then((res) => {
        if (cancelled) return
        setMessages(res.messages)
        if (res.otherUserName) setOtherUserName(res.otherUserName)
        setClubName(res.clubName)
        setBlocked(res.blocked)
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
    await apiFetch(`/chats/${id}/messages`, { method: 'POST', body: JSON.stringify({ body, training_id: attached?.id }) })
    setDraft('')
    setAttached(null)
    const res = await apiFetch<{ messages: Message[] }>(`/chats/${id}/messages`)
    setMessages(res.messages)
  }

  const quickReplies = user?.activeRole === 'coach' ? QUICK_REPLIES_COACH : QUICK_REPLIES_ATHLETE

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <div className="flex items-center justify-between px-6">
        <TopBar title={otherUserName} onBack={() => navigate(-1)} />
        <button
          type="button"
          onClick={() => setShowMenu(true)}
          aria-label="Meer opties"
          className="flex h-11 w-11 items-center justify-center text-xl text-ink"
        >
          ⋯
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-6 pb-4">
        {messages.map((m) => (
          <ChatBubble key={m.id} variant={m.mine ? 'mine' : 'other'} time={new Date(m.createdAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}>
            {m.trainingTitle && m.trainingDate && (
              <ChatTrainingCard
                mine={m.mine}
                title={m.trainingTitle}
                date={m.trainingDate}
                completionStatus={m.completionStatus}
                perceivedEffort={m.perceivedEffort}
                onClick={() =>
                  m.trainingId &&
                  navigate(user?.activeRole === 'coach' ? `/training/${m.trainingId}/bewerken` : `/training/${m.trainingId}/terugkijken`)
                }
              />
            )}
            {m.body}
          </ChatBubble>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line bg-card px-4 py-3">
        {blocked ? (
          <p className="py-2 text-center text-sm text-muted">Je kunt geen berichten meer sturen in deze chat.</p>
        ) : (
          <>
            {attached && (
              <div className="mb-2 flex items-center justify-between rounded-lg bg-accent-soft px-3 py-2 text-xs text-accent-text">
                <span>🏃 Over: {attached.title}</span>
                <button type="button" onClick={() => setAttached(null)} aria-label="Koppeling verwijderen">
                  ✕
                </button>
              </div>
            )}
            <div className="mb-2 flex gap-2 overflow-x-auto">
              {quickReplies.map((reply) => (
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
              <button
                type="button"
                onClick={() => navigate('/chat/toevoegen', { state: { returnTo: location.pathname } })}
                aria-label="Toevoegen"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-subtle text-lg"
              >
                +
              </button>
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
          </>
        )}
      </div>

      {showMenu && (
        <MeldenBlokkerenDialog
          chatId={Number(id)}
          otherUserName={otherUserName}
          clubName={clubName}
          onClose={() => setShowMenu(false)}
          onBlocked={() => setBlocked(true)}
        />
      )}
    </div>
  )
}
