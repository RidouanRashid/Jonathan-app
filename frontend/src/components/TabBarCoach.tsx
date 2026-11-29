export type CoachTab = 'overzicht' | 'planning' | 'chat' | 'atleten'

interface TabBarCoachProps {
  active: CoachTab
  onNavigate: (tab: CoachTab) => void
}

const tabs: Array<{ key: CoachTab; label: string }> = [
  { key: 'overzicht', label: 'Overzicht' },
  { key: 'planning', label: 'Planning' },
  { key: 'chat', label: 'Chat' },
  { key: 'atleten', label: 'Atleten' },
]

// Figma-component "Tab bar Coach" (node 7:138): volgorde Overzicht · Planning · Chat · Atleten.
export function TabBarCoach({ active, onNavigate }: TabBarCoachProps) {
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
