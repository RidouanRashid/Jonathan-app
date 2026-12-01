import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TabBarAthlete, type AthleteTab } from '../../components/TabBarAthlete'
import { Sidebar, type SidebarNavItem } from '../../components/Sidebar'
import { IconHome, IconCal, IconMsg, IconTrend, IconUser } from '../../components/NavIcons'
import { useAuth } from '../../lib/AuthContext'
import { useIsDesktop } from '../../lib/useIsDesktop'

const TAB_ROUTES: Record<AthleteTab, string> = {
  vandaag: '/vandaag',
  week: '/week',
  chat: '/chat',
  progressie: '/progressie',
  profiel: '/profiel',
}

function activeTabFor(pathname: string): AthleteTab {
  if (pathname.startsWith('/week') || pathname.startsWith('/training')) return 'week'
  if (pathname.startsWith('/chat')) return 'chat'
  if (pathname.startsWith('/progressie') || pathname.startsWith('/prs') || pathname.startsWith('/wedstrijd')) return 'progressie'
  if (pathname.startsWith('/profiel') || pathname.startsWith('/privacy') || pathname.startsWith('/instellingen') || pathname.startsWith('/help') || pathname.startsWith('/account')) {
    return 'profiel'
  }
  return 'vandaag'
}

// De web-zijbalk (9.6, node 201:1627) heeft dezelfde 5 items als de mobiele tab-balk,
// alleen "Vandaag" i.p.v. de kortere mobiele routenaam waar van toepassing.
const SIDEBAR_ITEMS: Array<SidebarNavItem & { key: AthleteTab }> = [
  { key: 'vandaag', label: 'Vandaag', to: '/vandaag', icon: IconHome },
  { key: 'week', label: 'Week', to: '/week', icon: IconCal },
  { key: 'chat', label: 'Chat', to: '/chat', icon: IconMsg },
  { key: 'progressie', label: 'Progressie', to: '/progressie', icon: IconTrend },
  { key: 'profiel', label: 'Profiel', to: '/profiel', icon: IconUser },
]

// Gedeelde schil voor atleet-routes: mobiel (< 1024px) = inhoud + TabBarAthlete onderaan
// (7:219); laptop/web (>=1024px) = donkere zijbalk ernaast i.p.v. de tab-balk (9.6).
export function AthleteLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isDesktop = useIsDesktop()
  const active = activeTabFor(location.pathname)

  if (isDesktop) {
    return (
      <div className="flex min-h-screen bg-bg">
        <Sidebar
          items={SIDEBAR_ITEMS}
          active={active}
          userName={user?.name ?? ''}
          userSubtitle={`Atleet${user?.groupName ? ` · ${user.groupName}` : ''}`}
        />
        <div className="flex-1">{children}</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <div className="flex-1 pb-20">{children}</div>
      <div className="fixed bottom-0 left-0 right-0">
        <TabBarAthlete active={active} onNavigate={(tab) => navigate(TAB_ROUTES[tab])} />
      </div>
    </div>
  )
}
