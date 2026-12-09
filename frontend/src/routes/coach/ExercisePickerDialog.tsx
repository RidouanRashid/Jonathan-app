import { useEffect, useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { Chip } from '../../components/Chip'
import { Tag } from '../../components/Tag'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

type Category = 'kracht' | 'sprint' | 'plyo' | 'mobiliteit'
const CATEGORY_LABEL: Record<Category, string> = { kracht: 'Kracht', sprint: 'Sprint', plyo: 'Plyo', mobiliteit: 'Mobiliteit' }

interface LibraryExercise {
  name: string
  category: Category
  scope: 'standaard' | 'club'
  aliases: string[]
  addedByName: string | null
}

// Figma 2.18 "Oefening kiezen" (node 251:2787) / 8.30 (node 253:3039) — 1 dialoog voor
// mobiel en web (zelfde responsive `Dialog.tsx`-patroon als elk ander modaal venster in deze
// retrofit), geopend vanuit `ExerciseDialog.tsx`'s "Kies uit de bibliotheek"-link. Tikken op
// een rij kiest 'm direct (zoals Figma's mobiele "X ⟶ BACK"-rijen) — Figma's 8.30 toont op
// desktop wél een extra "Annuleren"/"Kiezen"-knoppenpaar na het selecteren, maar dat voegt
// geen echte functionaliteit toe (de rij is al gekozen), dus hier bewust niet gedupliceerd.
export function ExercisePickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (name: string) => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | null>(null)
  const [exercises, setExercises] = useState<LibraryExercise[]>([])
  const [showNew, setShowNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState<Category>('kracht')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (category) params.set('category', category)
    apiFetch<{ exercises: LibraryExercise[] }>(`/exercise-library?${params.toString()}`).then((res) => setExercises(res.exercises))
  }, [query, category])

  async function addNew() {
    if (!newName.trim()) return
    setSaving(true)
    try {
      await apiFetch('/exercise-library', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim(), category: newCategory }),
      })
      onPick(newName.trim())
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog onClose={onClose} desktopWidthClassName="w-[620px]">
      <h2 className="font-heading text-xl font-bold text-ink">Oefening kiezen</h2>
      <p className="mt-1 text-sm text-muted-2">Bibliotheek</p>

      <div className="mt-4">
        <InputField label="Zoeken" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="bv. squat" state="focus" />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Chip label="Alles" selected={category === null} onClick={() => setCategory(null)} />
        {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
          <Chip key={c} label={CATEGORY_LABEL[c]} selected={category === c} onClick={() => setCategory(c)} />
        ))}
      </div>

      <div className="mt-3 max-h-[280px] divide-y divide-divider overflow-y-auto rounded-xl bg-bg">
        {exercises.map((ex) => (
          <button
            key={`${ex.scope}-${ex.name}`}
            type="button"
            onClick={() => onPick(ex.name)}
            className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left"
          >
            <span className="flex-1">
              <span className="block text-sm font-semibold text-ink">{ex.name}</span>
              {ex.scope === 'club' ? (
                <span className="block text-xs text-muted">Toegevoegd door {ex.addedByName}</span>
              ) : (
                ex.aliases.length > 0 && <span className="block text-xs text-muted">Ook gevonden als: {ex.aliases.join(', ')}</span>
              )}
            </span>
            <Tag label={ex.scope === 'club' ? 'Club' : 'Standaard'} variant={ex.scope === 'club' ? 'accent' : 'neutral'} />
          </button>
        ))}
        {exercises.length === 0 && <p className="px-3.5 py-3 text-sm text-muted">Niks gevonden.</p>}
      </div>

      {!showNew ? (
        <button
          type="button"
          onClick={() => {
            setShowNew(true)
            setNewName(query)
          }}
          className="mt-3 text-sm font-semibold text-accent"
        >
          + Nieuwe oefening voor de club
        </button>
      ) : (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-line p-3">
          <InputField label="Naam" value={newName} onChange={(e) => setNewName(e.target.value)} state="focus" />
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
              <Chip key={c} label={CATEGORY_LABEL[c]} selected={newCategory === c} onClick={() => setNewCategory(c)} />
            ))}
          </div>
          <Button variant="primary" disabled={saving || !newName.trim()} onClick={addNew}>
            Toevoegen
          </Button>
        </div>
      )}

      <div className="mt-4 rounded-xl border border-line bg-bg px-3.5 py-3 text-[13px] text-muted-2">
        Elke oefening heeft één naam met bekende afkortingen. Zo kloppen PR&apos;s, omrekenen en het inlezen van
        uploads.
      </div>
    </Dialog>
  )
}
