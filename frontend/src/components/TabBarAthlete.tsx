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
// Donkere varianten komen uit 4.16 (bg `#18191c`, rand `#2c2d32`, actief-icoon `#e2572f`) —
// zie CLAUDE.md/docs/screens.md: alleen Vandaag.tsx zelf is verder dark-mode-uitgevoerd,
// dus met deze tab-balk kan het onderste randje al wel donker ogen terwijl de rest van een
// scherm nog licht is, tot de volledige retrofit.
export function TabBarAthlete({ active, onNavigate }: TabBarAthleteProps) {
  return (
    <nav className="flex w-full border-t border-line bg-card pb-[22px] pt-2 dark:border-dark-divider dark:bg-dark-tabbar">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onNavigate(tab.key)}
          className={`min-h-11 flex-1 text-[11px] ${
            active === tab.key ? 'font-bold text-accent dark:text-dark-accent' : 'font-semibold text-muted dark:text-dark-muted'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
