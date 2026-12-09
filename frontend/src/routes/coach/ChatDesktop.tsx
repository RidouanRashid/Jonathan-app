import { useEffect, useRef, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { ChatBubble, ChatTrainingCard } from '../../components/ChatBubble'
import { Button } from '../../components/Button'
import { MeldenBlokkerenDialog } from '../../components/MeldenBlokkerenDialog'
import { apiFetch } from '../../lib/api'

interface ChatSummary {
  chatId: number
  otherUserId: number
  otherUserName: string
  lastMessage: string | null
  lastMessageAt: string | null
  trainingContext: string | null
  unreadCount: number
}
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

const QUICK_REPLIES = ['👍 Goed gedaan', 'Rust goed uit', 'Bel me even']

// 8.21 "Chat" (node 203:2539): laptop/web legt de chatlijst als paneel links + het
// geselecteerde gesprek rechts neer i.p.v. ernaartoe te navigeren — hergebruikt dezelfde
// /chats(/:id/messages)-data en de bestaande ChatBubble/ChatTrainingCard/Avatar-componenten
// als Chats.tsx/ChatThread.tsx.
export function ChatDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [clubName, setClubName] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    apiFetch<{ chats: ChatSummary[] }>('/chats').then((res) => {
      setChats(res.chats)
      if (res.chats.length > 0 && selectedId === null) setSelectedId(res.chats[0].chatId)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (selectedId === null) return
    let cancelled = false
    const load = () =>
      apiFetch<{ messages: Message[]; clubName: string | null; blocked: boolean }>(`/chats/${selectedId}/messages`).then((res) => {
        if (cancelled) return
        setMessages(res.messages)
        setClubName(res.clubName)
        setBlocked(res.blocked)
      })
    load()
    const interval = setInterval(load, 5000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [selectedId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  const selected = chats.find((c) => c.chatId === selectedId) ?? null

  async function send(body: string) {
    if (!body.trim() || selectedId === null) return
    await apiFetch(`/chats/${selectedId}/messages`, { method: 'POST', body: JSON.stringify({ body }) })
    setDraft('')
    const res = await apiFetch<{ messages: Message[] }>(`/chats/${selectedId}/messages`)
    setMessages(res.messages)
    apiFetch<{ chats: ChatSummary[] }>('/chats').then((r) => setChats(r.chats))
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <h1 className="flex-1 font-heading text-[28px] font-bold">Chat</h1>
        <button
          type="button"
          onClick={() => navigate('/bericht-aan-groep')}
          className="h-[50px] rounded-[14px] border border-border px-4 text-[14px] font-bold"
        >
          Bericht aan groep
        </button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex w-[340px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          {chats.map((chat) => (
            <button
              key={chat.chatId}
              type="button"
              onClick={() => setSelectedId(chat.chatId)}
              className={`flex items-center gap-2.5 border-t py-[11px] text-left first:border-t-0 ${
                selectedId === chat.chatId ? 'border-transparent rounded-[10px] bg-accent-soft px-2.5 -mx-2.5' : 'border-divider'
              }`}
            >
              <Avatar name={chat.otherUserName} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{chat.otherUserName}</span>
                <span className="block truncate text-xs text-muted">{chat.lastMessage ?? '—'}</span>
              </span>
              {chat.unreadCount > 0 && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent-text">
                  {chat.unreadCount}
                </span>
              )}
            </button>
          ))}
          {chats.length === 0 && <p className="text-sm text-muted">Nog geen chats.</p>}
        </div>

        {selected && (
          <div className="flex min-w-0 flex-1 flex-col rounded-2xl border border-line bg-card px-[18px] py-4">
            <div className="flex shrink-0 items-center gap-2.5 pb-3">
              <Avatar name={selected.otherUserName} size={36} />
              <span className="flex-1 font-semibold">{selected.otherUserName}</span>
              <Button variant="outline" onClick={() => setShowMenu(true)}>
                Melden of blokkeren
              </Button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto">
              {messages.map((m) => (
                <ChatBubble key={m.id} variant={m.mine ? 'mine' : 'other'} time={new Date(m.createdAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}>
                  {m.trainingTitle && m.trainingDate && (
                    <ChatTrainingCard
                      mine={m.mine}
                      title={m.trainingTitle}
                      date={m.trainingDate}
                      completionStatus={m.completionStatus}
                      perceivedEffort={m.perceivedEffort}
                      onClick={() => m.trainingId && navigate(`/training/${m.trainingId}/bewerken`)}
                    />
                  )}
                  {m.body}
                </ChatBubble>
              ))}
              <div ref={bottomRef} />
            </div>

            {blocked ? (
              <p className="mt-3 py-2 text-center text-sm text-muted">Je kunt geen berichten meer sturen in deze chat.</p>
            ) : (
              <>
                <div className="mt-3 flex shrink-0 gap-2 overflow-x-auto">
                  {QUICK_REPLIES.map((reply) => (
                    <button key={reply} type="button" onClick={() => send(reply)} className="shrink-0 rounded-full bg-subtle px-3 py-1 text-xs">
                      {reply}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex shrink-0 items-center gap-2.5">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && send(draft)}
                    placeholder="Typ een bericht…"
                    className="h-11 flex-1 rounded-xl border border-line bg-bg px-3.5 text-sm"
                  />
                  <Button variant="primary" onClick={() => send(draft)}>
                    Versturen
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showMenu && selected && (
        <MeldenBlokkerenDialog
          chatId={selected.chatId}
          otherUserName={selected.otherUserName}
          clubName={clubName}
          onClose={() => setShowMenu(false)}
          onBlocked={() => setBlocked(true)}
        />
      )}
    </div>
  )
}
