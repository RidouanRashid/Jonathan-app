import { useRef, useState } from 'react'
import voorkant from '../assets/body/figuur-voorkant.svg'
import achterkant from '../assets/body/figuur-achterkant.svg'

export interface BodyPoint {
  bodyLocation: string
  side: 'links' | 'rechts' | 'n.v.t.'
}

// Elke band is een hoogte-percentage van de lichaamsfiguur; bij een tik in die band
// kiest de atleet het precieze label uit een paar kandidaten (geen exacte Figma-hitboxen
// beschikbaar — zie CLAUDE.md-onderzoek bij 4.10/5.3, dit is een bewuste benadering).
const BANDS: Array<{ max: number; labels: string[] }> = [
  { max: 0.13, labels: ['Hoofd', 'Nek'] },
  { max: 0.3, labels: ['Schouder', 'Bovenarm'] },
  { max: 0.5, labels: ['Borst', 'Rug', 'Elleboog', 'Onderarm'] },
  { max: 0.68, labels: ['Onderrug', 'Heup', 'Lies', 'Pols'] },
  { max: 0.86, labels: ['Bovenbeen', 'Knie'] },
  { max: 1, labels: ['Kuit', 'Scheen', 'Enkel', 'Voet'] },
]

// Figma 4.10/5.3 "Tik waar je het voelt": 2 silhouetten (voorkant/achterkant). Een tik
// bepaalt kant (links/rechts, gespiegeld tov. de kijker) + een hoogte-band; de atleet
// kiest daarna het precieze label uit die band.
export function BodyMap({ onPick }: { onPick: (point: BodyPoint) => void }) {
  const [view, setView] = useState<'voorkant' | 'achterkant'>('voorkant')
  const [pending, setPending] = useState<{ side: BodyPoint['side']; labels: string[]; xPct: number; yPct: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const xPct = (e.clientX - rect.left) / rect.width
    const yPct = (e.clientY - rect.top) / rect.height
    // Voorkant kijkt de gebruiker aan: links op het scherm = lichaams-RECHTS (spiegel,
    // zoals bij een foto van een gezicht). Achterkant toont de rug: links op het scherm
    // = lichaams-LINKS (geen spiegeling, zelfde kant als op het scherm).
    const tappedScreenLeft = xPct < 0.5
    const side: BodyPoint['side'] = tappedScreenLeft === (view === 'voorkant') ? 'rechts' : 'links'
    const band = BANDS.find((b) => yPct <= b.max) ?? BANDS[BANDS.length - 1]
    setPending({ side, labels: band.labels, xPct, yPct })
  }

  return (
    <div>
      <div className="mb-2 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => setView('voorkant')}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${view === 'voorkant' ? 'bg-ink text-white' : 'bg-chip text-ink'}`}
        >
          Voorkant
        </button>
        <button
          type="button"
          onClick={() => setView('achterkant')}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${view === 'achterkant' ? 'bg-ink text-white' : 'bg-chip text-ink'}`}
        >
          Achterkant
        </button>
      </div>

      <div ref={containerRef} onClick={handleClick} className="relative mx-auto h-[200px] w-[91px] cursor-pointer">
        <img src={view === 'voorkant' ? voorkant : achterkant} alt={`Lichaam ${view}`} className="h-full w-full select-none" draggable={false} />
        {pending && (
          <span
            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-white"
            style={{ left: `${pending.xPct * 100}%`, top: `${pending.yPct * 100}%` }}
          />
        )}
      </div>

      {pending && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {pending.labels.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => onPick({ bodyLocation: label, side: pending.side })}
              className="rounded-full bg-chip px-3 py-[7px] text-xs font-semibold text-ink"
            >
              {label} {pending.side !== 'n.v.t.' ? `(${pending.side})` : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
