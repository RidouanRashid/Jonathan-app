import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { apiFetch } from '../../lib/api'
import { AthleteLayout } from './AthleteLayout'
import { ChatAthleteDesktop } from './ChatAthleteDesktop'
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

// Figma 5.18 "Chats" (node 187:1588) — atleet-kant, zelfde data als coach-kant `/chats`.
export function AthleteChats() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [chats, setChats] = useState<ChatSummary[]>([])

  useEffect(() => {
    apiFetch<{ chats: ChatSummary[] }>('/chats').then((res) => setChats(res.chats))
  }, [])

  if (isDesktop) {
    return (
      <AthleteLayout>
        <ChatAthleteDesktop navigate={navigate} />
      </AthleteLayout>
    )
  }

  return (
    <AthleteLayout>
      <div className="px-6 pt-12 text-ink">
        <p className="text-sm text-muted">{chats.length} coaches</p>
        <h1 className="font-heading text-2xl font-bold">Chat</h1>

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
              </span>
              {chat.unreadCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs text-white">{chat.unreadCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </AthleteLayout>
  )
}
