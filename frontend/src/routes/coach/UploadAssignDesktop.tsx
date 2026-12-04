import { useEffect, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface Group {
  id: number
  name: string
  memberCount: number
}

// 8.16 "Toewijzen & publiceren" (node 202:2723): Figma toont dit als een modaal venster
// over het Controleren-scherm heen; hier als eigen pagina op dezelfde /upload/:id/toewijzen
// route gehouden, consistent met hoe elk ander scherm in deze retrofit werkt. Figma's losse
// atleet-chips (Daan, Lina, ...) naast de groepchip zijn niet gebouwd: de backend accepteert
// wel een athlete_ids-array naast group_id, maar niets — ook mobiel niet — stuurt dat ooit,
// en de precieze interactie met group_id (wordt altijd samengevoegd, zie assign() in
// UploadController.php) is nooit uitgeprobeerd. Een nieuwe atleet-selectie-UI daarop bouwen
// zou ongeteste backend-aannames vastklikken, geen bestaand gedrag retrofitten.
export function UploadAssignDesktop({ id, navigate }: { id: string; navigate: ReturnType<typeof useNavigate> }) {
  const [groups, setGroups] = useState<Group[]>([])
  const [groupId, setGroupId] = useState<number | null>(null)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [timing, setTiming] = useState<'direct' | 'concept'>('direct')
  const [notify, setNotify] = useState(true)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState<number | null>(null)

  useEffect(() => {
    apiFetch<{ groups: Group[] }>('/groups').then((res) => {
      setGroups(res.groups)
      setGroupId(res.groups[0]?.id ?? null)
    })
  }, [])

  async function publish() {
    setSaving(true)
    try {
      const res = await apiFetch<{ trainingsCreated: number }>(`/uploads/${id}/assign`, {
        method: 'POST',
        body: JSON.stringify({
          group_id: groupId,
          timing,
          from_date: fromDate || undefined,
          to_date: toDate || undefined,
          notify_athletes: notify,
        }),
      })
      setDone(res.trainingsCreated)
      setTimeout(() => navigate('/planning'), 1200)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-screen items-center justify-center px-7 py-6 text-ink">
      <div className="flex w-[560px] flex-col gap-3 rounded-[20px] bg-card border border-line p-7">
        <h1 className="font-heading text-[22px] font-bold">Toewijzen &amp; publiceren</h1>

        <p className="text-xs font-bold uppercase tracking-wide text-muted">Aan wie?</p>
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupId(g.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${groupId === g.id ? 'bg-ink text-white' : 'bg-chip text-ink'}`}
            >
              {g.name} · {g.memberCount}
            </button>
          ))}
        </div>

        <p className="mt-2 text-xs font-bold uppercase tracking-wide text-muted">Periode (optioneel)</p>
        <div className="grid grid-cols-2 gap-2">
          <InputField label="Van" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <InputField label="Tot en met" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>

        <div className="mt-2 flex gap-1 rounded-xl bg-chip p-1">
          {(['direct', 'concept'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTiming(t)}
              className={`h-9 flex-1 rounded-[9px] text-[13px] font-bold ${timing === t ? 'bg-card text-ink' : 'text-muted-2'}`}
            >
              {t === 'direct' ? 'Nu publiceren' : 'Als concept bewaren'}
            </button>
          ))}
        </div>

        <label className="flex items-center justify-between py-2">
          <span>
            <span className="block text-sm font-semibold">Melding naar atleten</span>
            <span className="block text-xs text-muted">Ze zien het schema meteen in hun app</span>
          </span>
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-5 w-5 accent-ink" />
        </label>

        {done !== null && <p className="text-sm font-semibold text-success">{done} trainingen aangemaakt.</p>}

        <div className="mt-2 flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => navigate(-1)}>
            Terug
          </Button>
          <Button variant="primary" className="flex-1" disabled={saving || !groupId} onClick={publish}>
            Publiceren
          </Button>
        </div>
      </div>
    </div>
  )
}
