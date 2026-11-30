import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Chip } from '../../components/Chip'
import { Button } from '../../components/Button'
import { InputField } from '../../components/InputField'
import { apiFetch } from '../../lib/api'

// Figma 4.12 "PR invullen" (node 159:1558). Toont 1 oefening per keer voor elke PR die
// nog ontbreekt (gevuld vanuit `/prs/missing`), zoals de "Vul je PR's in"-link bedoelt.
export function FillPr() {
  const navigate = useNavigate()
  const [queue, setQueue] = useState<string[] | null>(null)
  const [value, setValue] = useState('')
  const [isEstimated, setIsEstimated] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiFetch<{ exerciseNames: string[] }>('/prs/missing').then((res) => setQueue(res.exerciseNames))
  }, [])

  if (queue === null) return null
  if (queue.length === 0) {
    return (
      <div className="min-h-screen bg-bg px-6 pb-10 pt-12 text-center text-ink">
        <p className="font-heading text-xl font-bold">Alles ingevuld</p>
        <p className="mt-1 text-sm text-muted">Je hebt al je PR&apos;s al eens ingevuld.</p>
        <Button variant="primary" className="mt-6 w-full" onClick={() => navigate('/vandaag')}>
          Terug naar Vandaag
        </Button>
      </div>
    )
  }

  const exerciseName = queue[0]

  async function save() {
    if (!value.trim()) return
    setSaving(true)
    try {
      await apiFetch('/prs', {
        method: 'POST',
        body: JSON.stringify({ exercise_name: exerciseName, value: value.trim(), is_estimated: isEstimated, category: 'kracht' }),
      })
      const rest = queue!.slice(1)
      setQueue(rest)
      setValue('')
      setIsEstimated(false)
      if (rest.length === 0) navigate('/vandaag')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title={`Wat is je max op ${exerciseName.toLowerCase()}?`} onBack={() => navigate(-1)} />
      <p className="text-sm text-muted">Je schema werkt met percentages. Met je max (1 herhaling) rekenen we het gewicht voor je uit.</p>

      <div className="mt-4">
        <InputField label={`${exerciseName} · max 1 herhaling`} value={value} onChange={(e) => setValue(e.target.value)} placeholder="bijv. 100 kg" />
      </div>

      <div className="mt-4 flex gap-2">
        <Chip label="Getest" selected={!isEstimated} onClick={() => setIsEstimated(false)} />
        <Chip label="Geschat" selected={isEstimated} onClick={() => setIsEstimated(true)} />
      </div>
      <p className="mt-2 text-xs text-muted">Weet je het niet precies? Een schatting is goed. Je coach kan het aanpassen.</p>

      <div className="mt-8 flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => setQueue(queue.slice(1))}>
          Later
        </Button>
        <Button variant="primary" className="flex-1" disabled={saving || !value.trim()} onClick={save}>
          Opslaan
        </Button>
      </div>
    </div>
  )
}
