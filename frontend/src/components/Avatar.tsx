// Niet als los component in de Figma-bibliotheek gevonden (zie CLAUDE.md) — afgeleid uit
// het daadwerkelijke gebruik op 4.1 Coach zoeken (initialen in een gekleurde cirkel).
interface AvatarProps {
  name: string
  size?: number
}

export function Avatar({ name, size = 44 }: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-heading font-bold text-accent-text"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials}
    </div>
  )
}
