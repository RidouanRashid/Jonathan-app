import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { apiFetch } from '../../lib/api'
import { useIsDesktop } from '../../lib/useIsDesktop'
import { TemplatePickerDesktop } from './TemplatePickerDesktop'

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

// Figma 2.5 "Sjabloon kiezen" (node 169:1244).
export function TemplatePicker() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const location = useLocation()
  const state = (location.state as NavState | null) ?? {}
  const [templates, setTemplates] = useState<Template[]>([])

  useEffect(() => {
    apiFetch<{ templates: Template[] }>('/templates').then((res) => setTemplates(res.templates))
  }, [])

  function startWith(sourceTemplateId: number | null) {
    navigate('/training/nieuw', { state: { ...state, sourceTemplateId } })
  }

  if (isDesktop) {
    return <TemplatePickerDesktop state={state} navigate={navigate} />
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar
        title="Nieuwe training"
        subtitle={[state.date, state.groupName].filter(Boolean).join(' · ') || undefined}
        onBack={() => navigate(-1)}
      />

      <button
        type="button"
        onClick={() => startWith(null)}
        className="mt-4 w-full rounded-lg border border-dashed border-border p-4 text-left font-semibold"
      >
        + Leeg beginnen
      </button>

      {templates.length > 0 && (
        <section className="mt-6">
          <p className="text-xs font-semibold text-muted">JE SJABLONEN</p>
          <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
            {templates.map((t) => (
              <button key={t.id} type="button" onClick={() => startWith(t.id)} className="block w-full p-3 text-left">
                <span className="block font-semibold">{t.name}</span>
                <span className="block text-xs text-muted">{t.blockCount} blokken</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
