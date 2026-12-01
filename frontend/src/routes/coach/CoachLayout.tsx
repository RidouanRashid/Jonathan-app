import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TabBarCoach, type CoachTab } from '../../components/TabBarCoach'
import { Sidebar, type SidebarNavItem } from '../../components/Sidebar'
import { IconHome, IconCal, IconInbox, IconMsg, IconUsers, IconUpload, IconUser } from '../../components/NavIcons'
import { useAuth } from '../../lib/AuthContext'
import { useIsDesktop } from '../../lib/useIsDesktop'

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

// De web-zijbalk (8.6, node 201:1884) heeft meer/andere items dan de mobiele tab-balk
// (Afrondingen/Uploaden/Profiel staan daar niet als eigen tab, maar wel in de zijbalk).
type SidebarKey = 'overzicht' | 'planning' | 'afrondingen' | 'chat' | 'atleten' | 'uploaden' | 'profiel'

const SIDEBAR_ITEMS: Array<SidebarNavItem & { key: SidebarKey }> = [
  { key: 'overzicht', label: 'Overzicht', to: '/overzicht', icon: IconHome },
  { key: 'planning', label: 'Planning', to: '/planning', icon: IconCal },
  { key: 'afrondingen', label: 'Afrondingen', to: '/afrondingen', icon: IconInbox },
  { key: 'chat', label: 'Chat', to: '/chats', icon: IconMsg },
  { key: 'atleten', label: 'Atleten', to: '/atleten', icon: IconUsers },
  { key: 'uploaden', label: 'Uploaden', to: '/upload', icon: IconUpload },
  { key: 'profiel', label: 'Profiel', to: '/profiel', icon: IconUser },
]

function activeSidebarFor(pathname: string): SidebarKey {
  if (pathname.startsWith('/afrondingen') || pathname.startsWith('/afronding') || pathname.startsWith('/klacht')) {
    return 'afrondingen'
  }
  if (pathname.startsWith('/planning') || pathname.startsWith('/training')) return 'planning'
  if (pathname.startsWith('/upload')) return 'uploaden'
  if (pathname.startsWith('/chat')) return 'chat'
  if (
    pathname.startsWith('/atleten') ||
    pathname.startsWith('/atleet') ||
    pathname.startsWith('/groep') ||
    pathname.startsWith('/koppelverzoeken')
  ) {
    return 'atleten'
  }
  if (pathname.startsWith('/profiel') || pathname.startsWith('/privacy') || pathname.startsWith('/instellingen')) {
    return 'profiel'
  }
  return 'overzicht'
}

// Gedeelde schil voor coach-routes: mobiel (< 1024px) = inhoud + TabBarCoach onderaan
// (7:138); laptop/web (>=1024px) = donkere zijbalk ernaast i.p.v. de tab-balk (8.6).
export function CoachLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isDesktop = useIsDesktop()
  const active = activeTabFor(location.pathname)
  const activeSidebar = activeSidebarFor(location.pathname)

  if (isDesktop) {
    return (
      <div className="flex min-h-screen bg-bg">
        <Sidebar
          items={SIDEBAR_ITEMS}
          active={activeSidebar}
          userName={user?.name ?? ''}
          userSubtitle={`Coach${user?.clubName ? ` · ${user.clubName}` : ''}`}
        />
        <div className="flex-1">{children}</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <div className="flex-1 pb-20">{children}</div>
      <div className="fixed bottom-0 left-0 right-0">
        <TabBarCoach active={active} onNavigate={(tab) => navigate(TAB_ROUTES[tab])} />
      </div>
    </div>
  )
}
