import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'
import { CoachLayout } from './CoachLayout'
import { UploadManageDesktop } from './UploadManageDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface Upload {
  id: number
  filename: string
  sourceType: string
  status: string
  totalTrainings: number
  createdAt: string
  groupName: string | null
  groupMemberCount: number | null
  completedCount: number
}

const STATUS_LABEL: Record<string, string> = {
  verwerken: 'Verwerken',
  controleren: 'Controleren',
  toegewezen: 'Toegewezen',
  concept: 'Concept',
  mislukt: 'Mislukt',
}

// Figma 2.14 "Upload beheren" (node 103:854).
export function UploadManage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [uploads, setUploads] = useState<Upload[]>([])

  async function load() {
    const res = await apiFetch<{ uploads: Upload[] }>('/uploads')
    setUploads(res.uploads)
  }

  useEffect(() => {
    load()
  }, [])

  async function removeConcept(id: number) {
    await apiFetch(`/uploads/${id}`, { method: 'DELETE' })
    load()
  }

  if (isDesktop) {
    return (
      <CoachLayout>
        <UploadManageDesktop uploads={uploads} onReload={load} navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Upload beheren" onBack={() => navigate(-1)} />

      <div className="mt-4 flex flex-col gap-2">
        {uploads.map((u) => (
          <div key={u.id} className="rounded-lg bg-card p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{u.filename}</span>
              <Tag label={STATUS_LABEL[u.status] ?? u.status} variant={u.status === 'toegewezen' ? 'success' : 'neutral'} />
            </div>
            <p className="text-xs text-muted">
              Geüpload {new Date(u.createdAt).toLocaleDateString('nl-NL')} · {u.totalTrainings} trainingen
            </p>
            <div className="mt-2 flex gap-3 text-xs font-semibold">
              <button type="button" onClick={() => navigate(`/upload/${u.id}/controleren`)} className="text-accent">
                Controleren
              </button>
              <button type="button" onClick={() => navigate(`/upload/${u.id}/toewijzen`)} className="text-accent">
                Toewijzen
              </button>
              {u.status !== 'toegewezen' && (
                <button type="button" onClick={() => removeConcept(u.id)} className="text-accent">
                  Verwijderen
                </button>
              )}
            </div>
          </div>
        ))}
        {uploads.length === 0 && <p className="text-sm text-muted">Nog geen uploads.</p>}
      </div>

      <p className="mt-4 rounded-lg bg-subtle p-3 text-xs text-muted">
        Verwijderen kan alleen bij concepten. Gepubliceerde trainingen trek je in; al ingevulde resultaten van
        atleten blijven altijd bewaard.
      </p>
    </div>
  )
}
