import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { apiFetch } from '../../lib/api'

interface Pending {
  id: number
  title: string
  date: string
  time: string | null
}

// Figma 5.7 "Nog invullen" (node 169:1472).
export function NogInvullen() {
  const navigate = useNavigate()
  const [trainings, setTrainings] = useState<Pending[] | null>(null)

  useEffect(() => {
    apiFetch<{ trainings: Pending[] }>('/athlete/pending-completions').then((res) => setTrainings(res.trainings))
  }, [])

  if (!trainings) return null

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Nog invullen" subtitle={`${trainings.length} ${trainings.length === 1 ? 'training' : 'trainingen'}`} onBack={() => navigate(-1)} />

      {trainings.length === 0 ? (
        <p className="mt-6 text-sm text-muted">Je hebt alles ingevuld. Goed bezig.</p>
      ) : (
        <div className="mt-4 divide-y divide-divider rounded-lg bg-card">
          {trainings.map((t) => (
            <button key={t.id} type="button" onClick={() => navigate(`/afronden/${t.id}`)} className="flex w-full items-center justify-between p-3 text-left">
              <span>
                <span className="block font-semibold">{t.title}</span>
                <span className="block text-xs text-muted">
                  {new Date(t.date).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}
                  {t.time ? ` · ${t.time.slice(0, 5)}` : ''}
                </span>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
