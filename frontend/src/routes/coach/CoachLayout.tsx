import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TabBarCoach, type CoachTab } from '../../components/TabBarCoach'

const TAB_ROUTES: Record<CoachTab, string> = {
  overzicht: '/overzicht',
  planning: '/planning',
  chat: '/chats',
  atleten: '/atleten',
}

function activeTabFor(pathname: string): CoachTab {
  if (pathname.startsWith('/planning') || pathname.startsWith('/upload') || pathname.startsWith('/training')) {
    return 'planning'
  }
  if (pathname.startsWith('/chat')) return 'chat'
  if (
    pathname.startsWith('/atleten') ||
    pathname.startsWith('/atleet') ||
    pathname.startsWith('/groep') ||
    pathname.startsWith('/koppelverzoeken')
  ) {
    return 'atleten'
  }
  return 'overzicht'
}

// Gedeelde mobiele schil voor coach-routes: inhoud + TabBarCoach onderaan (7:138).
export function CoachLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const active = activeTabFor(location.pathname)

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <div className="flex-1 pb-20">{children}</div>
      <div className="fixed bottom-0 left-0 right-0">
        <TabBarCoach active={active} onNavigate={(tab) => navigate(TAB_ROUTES[tab])} />
      </div>
    </div>
  )
}
