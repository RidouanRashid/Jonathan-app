import { Link } from 'react-router-dom'

export interface SidebarNavItem {
  key: string
  label: string
  to: string
  icon: (props: { className?: string }) => JSX.Element
}

interface SidebarProps {
  items: SidebarNavItem[]
  active: string
  userName: string
  userSubtitle: string
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

// Gedeelde laptop/web-zijbalk (sectie 8/9, Figma node 201:1884 "Zijbalk") — CoachLayout.tsx/
// AthleteLayout.tsx renderen 'm alleen op >=1024px (useIsDesktop), nooit de mobiele tab-balk
// ernaast. Coach en atleet delen dezelfde vorm, alleen de nav-items en het rol-label onder
// de avatar verschillen.
export function Sidebar({ items, active, userName, userSubtitle }: SidebarProps) {
  return (
    <div className="flex h-screen w-[232px] shrink-0 flex-col gap-1 overflow-y-auto bg-ink px-4 py-6">
      <div className="flex items-center gap-2.5 overflow-clip px-2 pb-5">
        <div className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-accent">
          <span className="font-heading text-[13px] font-bold text-white">CA</span>
        </div>
        <span className="font-heading text-base font-bold text-white">Coach Atleet</span>
      </div>

      {items.map((item) => {
        const isActive = item.key === active
        const Icon = item.icon
        return (
          <Link
            key={item.key}
            to={item.to}
            className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 ${isActive ? 'bg-white/[0.08]' : ''}`}
          >
            <Icon className={`size-[18px] shrink-0 ${isActive ? 'text-white' : 'text-on-dark-muted'}`} />
            <span className={`text-sm ${isActive ? 'font-bold text-white' : 'font-semibold text-on-dark-muted'}`}>{item.label}</span>
          </Link>
        )
      })}

      <div className="min-h-px w-full flex-1" />

      <div className="flex w-full items-center gap-2.5 px-2 py-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft">
          <span className="text-xs font-bold text-accent-text">{initialsOf(userName)}</span>
        </div>
        <div className="flex flex-col overflow-hidden whitespace-nowrap">
          <span className="text-[13px] font-bold text-white">{userName}</span>
          <span className="text-[11px] text-on-dark-muted">{userSubtitle}</span>
        </div>
      </div>
    </div>
  )
}
