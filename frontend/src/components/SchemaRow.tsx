export type SchemaRowRole = 'kop' | 'regel' | 'resultaat'

interface SchemaRowProps {
  role: SchemaRowRole
  oefening: string
  volume?: string
  // UI-label is "Doel" (letterlijke Figma-tekst); het onderliggende veld heet `intensity` (Engels, zie CLAUDE.md).
  doel?: string
  rust?: string
  resultaat?: string
}

// Figma-component "Schema-regel" (node 7:271): rollen Kop / Regel / Resultaat.
// Kolombreedtes: Oefening flex-1, Volume 56px, Doel 72px, Rust 52px (Kop/Regel) —
// bij Resultaat vervangt een 64px resultaat-kolom (groen, bold) de Rust-kolom.
export function SchemaRow({ role, oefening, volume, doel, rust, resultaat }: SchemaRowProps) {
  const isHeader = role === 'kop'
  const textClass = isHeader ? 'text-[11px] text-muted' : 'text-[13px] text-ink'
  const borderClass = role !== 'kop' ? 'border-t border-divider' : ''

  return (
    <div className={`flex items-center gap-2 py-2 ${borderClass} ${textClass}`}>
      <span className="flex-1">{oefening}</span>
      <span className="w-14 text-right">{volume}</span>
      <span className="w-[72px] text-right">{doel}</span>
      {role === 'resultaat' ? (
        <span className="w-16 text-right font-bold text-success">{resultaat}</span>
      ) : (
        <span className="w-[52px] text-right">{rust}</span>
      )}
    </div>
  )
}
