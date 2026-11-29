export type TagVariant = 'accent' | 'success' | 'neutral'

interface TagProps {
  label: string
  variant?: TagVariant
}

const variantClasses: Record<TagVariant, string> = {
  accent: 'bg-accent-soft text-accent-text',
  success: 'bg-success-soft text-success-text',
  neutral: 'bg-subtle text-muted-2',
}

// Figma-component "Tag" (node 3:46): Accent / Success / Neutral. rounded-6 px-8 py-3.
export function Tag({ label, variant = 'neutral' }: TagProps) {
  return (
    <span className={`rounded-[6px] px-2 py-[3px] text-[11px] font-bold ${variantClasses[variant]}`}>
      {label}
    </span>
  )
}
