import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Tag } from '../../components/Tag'
import { apiFetch } from '../../lib/api'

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
  toegewezen: 'Gepubliceerd',
  concept: 'Concept',
  mislukt: 'Mislukt',
}

// 8.17 "Upload beheren" (node 202:2891): laptop/web legt een lijst links neer met een
// detailpaneel rechts voor de geselecteerde upload — hergebruikt dezelfde /uploads-data als
// UploadManage.tsx, aangevuld met groupName/groupMemberCount/completedCount (nieuwe
// leesvelden op UploadController::index(), geen nieuwe mutatie). Figma's "Alle trainingen
// intrekken"-knop is niet gebouwd: er bestaat nergens — ook niet mobiel — een bulk-actie om
// gepubliceerde trainingen terug naar concept te zetten, en de precieze semantiek daarvan
// (wat gebeurt er met al ingevulde afrondingen tijdens de overgang) is nooit uitgewerkt of
// getest. Dat is een nieuwe mobiele feature, geen desktop-retrofit van iets bestaands.
export function UploadManageDesktop({
  uploads,
  onReload,
  navigate,
}: {
  uploads: Upload[]
  onReload: () => void
  navigate: ReturnType<typeof useNavigate>
}) {
  const [selected, setSelected] = useState(0)
  const current = uploads[selected] as Upload | undefined

  async function removeConcept(id: number) {
    await apiFetch(`/uploads/${id}`, { method: 'DELETE' })
    onReload()
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">Eerdere uploads</p>
          <h1 className="font-heading text-[28px] font-bold">Upload beheren</h1>
        </div>
        <Button variant="primary" onClick={() => navigate('/upload')}>
          Nieuw bestand
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex flex-1 flex-col overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Uploads</p>
          {uploads.map((u, i) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setSelected(i)}
              className={`flex items-center gap-2.5 border-t py-[11px] text-left first:border-t-0 ${
                selected === i ? 'border-transparent rounded-[10px] bg-accent-soft px-2.5 -mx-2.5' : 'border-divider'
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{u.filename}</span>
                <span className="block text-xs text-muted">
                  {new Date(u.createdAt).toLocaleDateString('nl-NL')} · {u.totalTrainings} trainingen
                  {u.groupName ? ` · ${u.groupName}` : ''}
                </span>
              </span>
              <Tag label={STATUS_LABEL[u.status] ?? u.status} variant={u.status === 'toegewezen' ? 'success' : 'neutral'} />
            </button>
          ))}
          {uploads.length === 0 && <p className="text-sm text-muted">Nog geen uploads.</p>}
        </div>

        {current && (
          <div className="flex w-[460px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
            <p className="font-heading text-base font-bold">{current.filename}</p>

            <div className="border-t border-divider py-[11px] first:border-t-0 first:pt-0">
              <p className="text-sm font-semibold">Geüpload</p>
              <p className="text-xs text-muted">{new Date(current.createdAt).toLocaleDateString('nl-NL')}</p>
            </div>
            <div className="border-t border-divider py-[11px]">
              <p className="text-sm font-semibold">Trainingen</p>
              <p className="text-xs text-muted">{current.totalTrainings}</p>
            </div>
            <div className="border-t border-divider py-[11px]">
              <p className="text-sm font-semibold">Toegewezen aan</p>
              <p className="text-xs text-muted">
                {current.groupName ? `${current.groupName} (${current.groupMemberCount} atleten)` : 'Nog niet toegewezen'}
              </p>
            </div>
            <div className="border-t border-divider py-[11px]">
              <p className="text-sm font-semibold">Al afgerond</p>
              <p className="text-xs text-muted">{current.completedCount}</p>
            </div>

            <Button variant="outline" className="w-full" onClick={() => navigate(`/upload/${current.id}/controleren`)}>
              Controleren
            </Button>
            <Button variant="outline" className="w-full" onClick={() => navigate(`/upload/${current.id}/toewijzen`)}>
              Toewijzen
            </Button>
            {current.status !== 'toegewezen' && (
              <Button variant="outline" className="w-full" onClick={() => removeConcept(current.id)}>
                Verwijderen
              </Button>
            )}

            <div className="rounded-xl border border-line bg-bg px-3 py-2.5 text-[13px] text-muted-2">
              Verwijderen kan alleen bij concepten. Gepubliceerde trainingen trek je in; al ingevulde resultaten van
              atleten blijven altijd bewaard.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
