import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TabBarAthlete, type AthleteTab } from '../../components/TabBarAthlete'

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

// Gedeelde mobiele schil voor atleet-routes: inhoud + TabBarAthlete onderaan (7:219).
export function AthleteLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const active = activeTabFor(location.pathname)

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <div className="flex-1 pb-20">{children}</div>
      <div className="fixed bottom-0 left-0 right-0">
        <TabBarAthlete active={active} onNavigate={(tab) => navigate(TAB_ROUTES[tab])} />
      </div>
    </div>
  )
}
