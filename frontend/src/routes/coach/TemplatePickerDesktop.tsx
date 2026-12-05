import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'

interface Template {
  id: number
  name: string | null
  blockCount: number
  updatedAt: string
}
interface NavState {
  date?: string
  groupId?: number
  groupName?: string
}

// Onderdeel van 8.10 "Training maken" (node 202:1680)'s "Begin met"-paneel: op mobiel is
// dit een apart scherm (2.5 Sjabloon kiezen) vóórdat de training zelfs bestaat — dezelfde
// volgorde blijft hier (eigen pagina op /planning/sjabloon-kiezen), in plaats van het in
// TrainingEditorDesktop te proppen vóórdat er een training-id is om op te laden.
export function TemplatePickerDesktop({ state, navigate }: { state: NavState; navigate: ReturnType<typeof useNavigate> }) {
  const [templates, setTemplates] = useState<Template[]>([])

  useEffect(() => {
    apiFetch<{ templates: Template[] }>('/templates').then((res) => setTemplates(res.templates))
  }, [])

  function startWith(sourceTemplateId: number | null) {
    navigate('/training/nieuw', { state: { ...state, sourceTemplateId } })
  }

  const subtitle = [state.date, state.groupName].filter(Boolean).join(' · ')
  return (
    <div className="flex h-screen items-center justify-center bg-bg px-7 text-ink">
      <div className="flex w-[480px] flex-col gap-3 rounded-[20px] border border-line bg-card p-7">
        <div>
          <p className="text-sm text-muted-2">{subtitle}</p>
          <h1 className="font-heading text-2xl font-bold">Nieuwe training</h1>
        </div>
        <button type="button" onClick={() => startWith(null)} className="rounded-xl border border-dashed border-border p-4 text-left font-semibold">
          + Leeg beginnen
        </button>
        {templates.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Je sjablonen</p>
            <div className="mt-1.5 flex flex-col divide-y divide-divider rounded-xl border border-line">
              {templates.map((t) => (
                <button key={t.id} type="button" onClick={() => startWith(t.id)} className="p-3 text-left">
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-xs text-muted">{t.blockCount} blokken</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
