// Niet als los component in de Figma-bibliotheek gevonden — afgeleid uit het gebruik op
// 1.2/1.3 (privacyverklaring) en 1.4 ("Blijf ingelogd").
interface CheckboxProps {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function Checkbox({ label, description, checked, onChange }: CheckboxProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
      />
      <span>
        <span className="block text-sm text-ink">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
    </label>
  )
}
