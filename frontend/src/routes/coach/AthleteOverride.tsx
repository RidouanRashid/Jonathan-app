import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface Row {
  schemaRowId: number
  exerciseName: string
  volume: string | null
  intensity: string | null
  rest: string | null
  action: 'overgeslagen' | 'vervangen' | 'minder_volume' | 'opmerking' | 'nieuw' | null
  note: string | null
}

const ACTION_LABEL: Record<NonNullable<Row['action']>, string> = {
  overgeslagen: 'Overgeslagen',
  vervangen: 'Vervangen',
  minder_volume: 'Minder volume',
  opmerking: 'Opmerking',
  nieuw: 'Nieuw',
}

const QUICK_ACTIONS: Array<NonNullable<Row['action']>> = ['overgeslagen', 'vervangen', 'minder_volume', 'opmerking']

// Figma 2.17 "Aanpassen voor één atleet" (node 185:1360).
export function AthleteOverride() {
  const { id, athleteId } = useParams()
  const navigate = useNavigate()
  const [athleteName, setAthleteName] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [notify, setNotify] = useState(true)
  const [activeRow, setActiveRow] = useState<number | null>(null)

  async function load() {
    const [view, athlete] = await Promise.all([
      apiFetch<{ rows: Row[] }>(`/trainings/${id}/athletes/${athleteId}`),
      apiFetch<{ name: string }>(`/athletes/${athleteId}`),
    ])
    setRows(view.rows)
    setAthleteName(athlete.name)
  }

  useEffect(() => {
    load()
  }, [id, athleteId])

  async function applyAction(schemaRowId: number, action: NonNullable<Row['action']>) {
    await apiFetch(`/trainings/${id}/athletes/${athleteId}/overrides`, {
      method: 'POST',
      body: JSON.stringify({ schema_row_id: schemaRowId, action, notify }),
    })
    setActiveRow(null)
    load()
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title={`Aanpassen voor ${athleteName.split(' ')[0]}`} onBack={() => navigate(-1)} />

      <div className="mt-4 rounded-lg bg-accent-soft p-3 text-sm text-accent-text">
        Alleen voor {athleteName.split(' ')[0]}. De groep houdt het gewone schema.
      </div>

      <section className="mt-4">
        <p className="text-xs font-semibold text-muted">SCHEMA VAN {athleteName.toUpperCase()}</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          {rows.map((row) => (
            <div key={row.schemaRowId} className="p-3">
              <button type="button" onClick={() => setActiveRow(activeRow === row.schemaRowId ? null : row.schemaRowId)} className="flex w-full items-center justify-between text-left">
                <span>
                  <span className="block font-semibold">{row.exerciseName}</span>
                  <span className="block text-xs text-muted">
                    {row.volume} · {row.intensity}
                  </span>
                </span>
                {row.action && <Tag label={ACTION_LABEL[row.action]} variant={row.action === 'nieuw' ? 'accent' : 'neutral'} />}
              </button>

              {activeRow === row.schemaRowId && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUICK_ACTIONS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => applyAction(row.schemaRowId, a)}
                      className="rounded-full bg-subtle px-3 py-1 text-xs"
                    >
                      {ACTION_LABEL[a]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <label className="mt-4 flex items-center justify-between rounded-lg bg-card p-3">
        <span>
          <span className="block text-sm">{athleteName.split(' ')[0]} krijgt een melding</span>
          <span className="block text-xs text-muted">Mark heeft je training aangepast</span>
        </span>
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-5 w-5 accent-ink" />
      </label>

      <Button variant="primary" className="mt-6 w-full" onClick={() => navigate(-1)}>
        Opslaan voor {athleteName.split(' ')[0]}
      </Button>
    </div>
  )
}
