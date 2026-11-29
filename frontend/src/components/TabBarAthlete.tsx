export type AthleteTab = 'vandaag' | 'week' | 'chat' | 'progressie' | 'profiel'

interface TabBarAthleteProps {
  active: AthleteTab
  onNavigate: (tab: AthleteTab) => void
}

const tabs: Array<{ key: AthleteTab; label: string }> = [
  { key: 'vandaag', label: 'Vandaag' },
  { key: 'week', label: 'Week' },
  { key: 'chat', label: 'Chat' },
  { key: 'progressie', label: 'Progressie' },
  { key: 'profiel', label: 'Profiel' },
]

// Figma-component "Tab bar Atleet" (node 7:219): volgorde Vandaag · Week · Chat · Progressie · Profiel.
export function TabBarAthlete({ active, onNavigate }: TabBarAthleteProps) {
  return (
    <nav className="flex w-full border-t border-line bg-card pb-[22px] pt-2">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onNavigate(tab.key)}
          className={`min-h-11 flex-1 text-[11px] ${
            active === tab.key ? 'font-bold text-accent' : 'font-semibold text-muted'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
