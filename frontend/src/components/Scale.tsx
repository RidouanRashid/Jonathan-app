interface ScaleProps {
  value: number | null
  onChange: (value: number) => void
  // "single": alleen het gekozen cijfer is gevuld (RPE/zwaarte-schaal).
  // "fill": alle cijfers t/m de gekozen waarde zijn gevuld (pijn-schaal).
  fillMode: 'single' | 'fill'
  lowLabel: string
  highLabel: string
}

// Gedeeld "Schaal 1-10"-component (zie CLAUDE.md): 2 visuele varianten van dezelfde
// onderliggende interactie, gebruikt voor zowel RPE/zwaarte (4.9/5.1/5.2) als pijn (4.10/5.3).
export function Scale({ value, onChange, fillMode, lowLabel, highLabel }: ScaleProps) {
  return (
    <div>
      <div className="flex gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const filled = fillMode === 'fill' ? value !== null && n <= value : value === n
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              aria-label={`${n}`}
              className={`h-10 flex-1 rounded-lg text-sm font-bold ${filled ? 'bg-accent text-white' : 'bg-chip text-ink'}`}
            >
              {n}
            </button>
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  )
}
