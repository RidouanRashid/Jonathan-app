import type { ReactNode } from 'react'

// Niet als los component in de Figma-bibliotheek gevonden — afgeleid uit 4.15 Coach
// uitnodigen: bottom sheet over een gedimde achtergrond, tikken op de achtergrond = terug.
interface DialogProps {
  onClose: () => void
  children: ReactNode
}

export function Dialog({ onClose, children }: DialogProps) {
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
