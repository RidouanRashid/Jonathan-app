interface ChipProps {
  label: string
  selected?: boolean
  onClick?: () => void
}

// Figma-component "Chip" (node 3:32): Selected / Default. rounded-full px-12 py-7.
export function Chip({ label, selected = false, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-[7px] text-xs font-semibold ${
        selected ? 'bg-ink text-white' : 'bg-chip text-ink'
      }`}
    >
      {label}
    </button>
  )
}
