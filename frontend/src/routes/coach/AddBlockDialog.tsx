import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'

export type BlockType = 'baan' | 'kracht' | 'warming_up' | 'notitie'

const TYPES: Array<{ key: BlockType; icon: string; title: string; subtitle: string }> = [
  { key: 'baan', icon: '🏃', title: 'Baan', subtitle: 'Sprint, tempo, horden, starts' },
  { key: 'kracht', icon: '🏋️', title: 'Kracht', subtitle: 'Gym, plyo, core' },
  { key: 'warming_up', icon: '🔥', title: 'Warming-up', subtitle: 'Of cooling-down' },
  { key: 'notitie', icon: '📝', title: 'Notitie', subtitle: 'Vrije tekst van de coach' },
]

const STRENGTH_GOALS = [
  'Maximale kracht',
  'Explosief / power',
  'Krachtuithouding',
  'Plyometrie',
  'Core / stabiliteit',
  'Mobiliteit',
  'Preventie',
]

const TYPE_LABEL: Record<BlockType, string> = { baan: 'Baan', kracht: 'Kracht', warming_up: 'Warming-up', notitie: 'Notitie' }

// Figma 2.7 "Blok toevoegen" (node 10:447) — bottom sheet.
export function AddBlockDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (block: { title: string; blockType: BlockType; strengthGoal: string | null }) => void
}) {
  const [type, setType] = useState<BlockType>('baan')
  const [goal, setGoal] = useState<string | null>(null)

  return (
    <Dialog onClose={onClose}>
      <h2 className="font-heading text-xl font-bold text-ink">Blok toevoegen</h2>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {TYPES.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setType(t.key)}
            className={`rounded-lg border p-3 text-left ${type === t.key ? 'border-2 border-ink' : 'border-line'}`}
          >
            <span className="block text-xl">{t.icon}</span>
            <span className="mt-1 block font-semibold">{t.title}</span>
            <span className="block text-xs text-muted">{t.subtitle}</span>
          </button>
        ))}
      </div>

      {type === 'kracht' && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-muted">DOEL VAN DE KRACHT</p>
          <div className="flex flex-wrap gap-2">
            {STRENGTH_GOALS.map((g) => (
              <Chip key={g} label={g} selected={goal === g} onClick={() => setGoal(goal === g ? null : g)} />
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-muted">Elk blok gebruikt dezelfde kolommen: Oefening · Volume · Doel · Rust.</p>

      <Button
        variant="primary"
        className="mt-4 w-full"
        onClick={() => onCreate({ title: TYPE_LABEL[type], blockType: type, strengthGoal: goal })}
      >
        Oefening toevoegen
      </Button>
    </Dialog>
  )
}
