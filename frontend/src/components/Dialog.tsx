import type { ReactNode } from 'react'
import { useIsDesktop } from '../lib/useIsDesktop'

// Niet als los component in de Figma-bibliotheek gevonden — afgeleid uit 4.15 Coach
// uitnodigen: bottom sheet over een gedimde achtergrond, tikken op de achtergrond = terug.
// Laptop/web (>=1024px): gecentreerde kaart i.p.v. bottom sheet — zelfde patroon als elk
// ander "modaal venster"-scherm in de Tier 5-retrofit (8.3/8.16/9.20), zodat elke bestaande
// gebruiker van dit component (WeekPickerDialog 8.9, CancelOrMoveDialog 8.12,
// AddBlockDialog/ExerciseDialog binnen 8.10) in 1 keer een passende desktop-weergave krijgt.
interface DialogProps {
  onClose: () => void
  children: ReactNode
}

export function Dialog({ onClose, children }: DialogProps) {
  const isDesktop = useIsDesktop()

  if (isDesktop) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60" onClick={onClose}>
        <div
          className="max-h-[85vh] w-[480px] overflow-y-auto rounded-[20px] border border-line bg-card p-7"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          {children}
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-overlay/60" onClick={onClose}>
      <div
        className="w-full rounded-t-2xl bg-card p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
        {children}
      </div>
    </div>
  )
}
