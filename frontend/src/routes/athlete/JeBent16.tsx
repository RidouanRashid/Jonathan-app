import { Button } from '../../components/Button'
import { useIsDesktop } from '../../lib/useIsDesktop'

// Figma 1.15 "Je bent 16" (node 247:2812) / 9.35 (web, zelfde inhoud). Verschijnt eenmalig
// zodra een atleet die als minderjarige registreerde (dus met een `parent_email`, zie
// 1.11/OnboardingController) zelf 16 wordt — de toestemming gaat dan over van ouder naar
// atleet. Figma's 2 schakelaars zijn hier bewust niet-interactief (alleen "Zo houden" is een
// echte knop in Figma; losstaand "uitzetten" bestaat hier niet als actie) — wie health-
// gegevens wil uitzetten doet dat al via Privacy & account, niet via dit eenmalige scherm.
// Trigger/dismiss is client-side (localStorage, zie Vandaag.tsx), zelfde patroon als "Eerste
// keer" (coach/Overview.tsx) — er bestaat geen backend-vlag die bijhoudt of dit al getoond
// is, en "Zo houden" muteert ook niets: de bestaande toestemming blijft gewoon staan.
export function JeBent16({ onDismiss }: { onDismiss: () => void }) {
  const isDesktop = useIsDesktop()

  const body = (
    <>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-2xl" aria-hidden="true">
        🎂
      </div>
      <h1 className="mt-4 font-heading text-xl font-bold">Je bent 16</h1>
      <p className="mt-2 text-sm text-muted-2">
        Vanaf nu beslis je zelf over je gezondheidsgegevens. Je ouder krijgt hier een bericht over en kijkt niet meer
        mee.
      </p>

      <p className="mt-4 text-xs font-semibold text-muted">JE OUDER GAF TOESTEMMING VOOR</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-bg p-3">
        <div className="flex items-center justify-between py-2 text-sm">
          <span>
            <span className="block font-semibold">Klachten en blessures</span>
            <span className="block text-xs text-muted">Zo houden of uitzetten</span>
          </span>
          <span className="h-[26px] w-11 shrink-0 rounded-full bg-accent" aria-hidden="true" />
        </div>
        <div className="flex items-center justify-between py-2 text-sm">
          <span>
            <span className="block font-semibold">Ziekmeldingen</span>
            <span className="block text-xs text-muted">Zo houden of uitzetten</span>
          </span>
          <span className="h-[26px] w-11 shrink-0 rounded-full bg-accent" aria-hidden="true" />
        </div>
      </div>

      <p className="mt-3 rounded-lg bg-bg p-3 text-xs text-muted">Zet je iets uit, dan wissen we die gegevens direct.</p>

      <Button variant="primary" onClick={onDismiss} className="mt-4 w-full">
        Zo houden
      </Button>
    </>
  )

  if (isDesktop) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60">
        <div className="w-[480px] rounded-[20px] border border-line bg-card p-7 text-ink">{body}</div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-overlay/60">
      <div className="w-full rounded-t-2xl bg-card p-6 text-ink">{body}</div>
    </div>
  )
}
