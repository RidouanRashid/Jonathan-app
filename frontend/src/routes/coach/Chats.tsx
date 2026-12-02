import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { apiFetch } from '../../lib/api'
import { CoachLayout } from './CoachLayout'
import { ChatDesktop } from './ChatDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface ChatSummary {
  chatId: number
  otherUserId: number
  otherUserName: string
  lastMessage: string | null
  lastMessageAt: string | null
  trainingContext: string | null
  unreadCount: number
}

// Figma 3.5 "Chats" (node 147:1284).
export function Chats() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [chats, setChats] = useState<ChatSummary[]>([])

  useEffect(() => {
    apiFetch<{ chats: ChatSummary[] }>('/chats').then((res) => setChats(res.chats))
  }, [])

  const unreadTotal = chats.reduce((sum, c) => sum + (c.unreadCount > 0 ? 1 : 0), 0)

  if (isDesktop) {
    return (
      <CoachLayout>
        <ChatDesktop navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <CoachLayout>
      <div className="px-6 pt-12 text-ink">
        <p className="text-sm text-muted">
          {chats.length} atleten · {unreadTotal} ongelezen
        </p>
        <h1 className="font-heading text-2xl font-bold">Chats</h1>

        <button
          type="button"
          onClick={() => navigate('/bericht-aan-groep')}
          className="mt-4 flex w-full items-center gap-3 rounded-lg bg-card p-3 text-left"
        >
          <span aria-hidden="true">👥</span>
          <span className="font-semibold">Bericht aan een hele groep</span>
        </button>

        <div className="mt-4 divide-y divide-divider rounded-lg bg-card">
          {chats.map((chat) => (
            <button
              key={chat.chatId}
              type="button"
              onClick={() => navigate(`/chat/${chat.chatId}`)}
              className="flex w-full items-center gap-3 p-3 text-left"
            >
              <Avatar name={chat.otherUserName} />
              <span className="flex-1">
                <span className="flex items-center justify-between">
                  <span className="font-semibold">{chat.otherUserName}</span>
                  <span className={`text-xs ${chat.unreadCount > 0 ? 'font-semibold text-accent' : 'text-muted'}`}>
                    {chat.lastMessageAt ? new Date(chat.lastMessageAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) : ''}
                  </span>
                </span>
                <span className="block truncate text-sm text-muted">{chat.lastMessage ?? '—'}</span>
                {chat.trainingContext && (
                  <span className="mt-1 inline-block rounded bg-accent-soft px-2 py-0.5 text-xs text-accent-text">
                    {chat.trainingContext}
                  </span>
                )}
              </span>
              {chat.unreadCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs text-white">
                  {chat.unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </CoachLayout>
  )
}
