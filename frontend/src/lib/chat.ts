import type { NavigateFunction } from 'react-router-dom'
import { apiFetch } from './api'

// "Bespreek deze training" / "Stuur een bericht" (4.8, 4.11, 4.14): vindt of maakt het
// 1-op-1 gesprek met die gebruiker en navigeert er direct naartoe.
export async function openChatWith(userId: number, navigate: NavigateFunction): Promise<void> {
  const { chatId } = await apiFetch<{ chatId: number }>(`/chats/with/${userId}`)
  navigate(`/chat/${chatId}`)
}
