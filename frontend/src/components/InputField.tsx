import type { InputHTMLAttributes } from 'react'

export type InputFieldState = 'standaard' | 'focus' | 'controleren'

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  state?: InputFieldState
}

const stateClasses: Record<InputFieldState, string> = {
  standaard: 'bg-white border border-line',
  focus: 'bg-white border-[1.5px] border-ink',
  // "Controleren": gebruikt in de upload-controleer-flow (2.12/8.15) voor twijfelgevallen.
  controleren: 'bg-warn-soft border-[1.5px] border-warn-line',
}

// Figma-component "Invoerveld" (node 7:246): 3 states — Standaard / Focus / Controleren.
export function InputField({
  label,
  state = 'standaard',
  className = '',
  ...props
}: InputFieldProps) {
  return (
    <label className="flex flex-col gap-1">
      {label && <span className="text-xs font-semibold text-muted-2">{label}</span>}
      <input className={`h-12 rounded-lg px-3 text-ink ${stateClasses[state]} ${className}`} {...props} />
    </label>
  )
}
