// Tijdelijke plek-houder voor routes die in een latere sectie van fase 1 echt gebouwd worden
// (zie docs/screens.md). Géén Figma-scherm — dus nooit op "klaar" zetten.
export function Placeholder({ title, section }: { title: string; section: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <p className="font-heading text-xl font-bold">{title}</p>
      <p className="mt-2 text-sm text-muted">Dit scherm volgt in fase 1, {section}.</p>
    </div>
  )
}
