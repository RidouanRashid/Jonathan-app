interface TopBarProps {
  title: string
  subtitle?: string
  onBack?: () => void
}

// Figma-component "Top bar" (node 7:230): Terug=Ja (rij: backknop 44px + titel/subtitel) /
// Terug=Nee (kolom: subtitel boven, titel 26px bold eronder).
export function TopBar({ title, subtitle, onBack }: TopBarProps) {
  if (onBack) {
    return (
      <div className="flex items-center gap-2 pb-2 pt-11">
        <button
          type="button"
          onClick={onBack}
          aria-label="Terug"
          className="flex h-11 w-11 items-center justify-center text-ink"
        >
          ←
        </button>
        <div>
          <p className="font-heading text-xl font-bold text-ink">{title}</p>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1 pb-2 pt-12">
      {subtitle && <p className="text-[13px] text-muted">{subtitle}</p>}
      <p className="font-heading text-[26px] font-bold text-ink">{title}</p>
    </div>
  )
}
