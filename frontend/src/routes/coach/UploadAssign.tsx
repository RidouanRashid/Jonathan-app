import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { InputField } from '../../components/InputField'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { CoachLayout } from './CoachLayout'
import { UploadAssignDesktop } from './UploadAssignDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface Group {
  id: number
  name: string
  memberCount: number
}

// Figma 2.13 "Toewijzen & publiceren" (node 11:522).
export function UploadAssign() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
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

  if (isDesktop) {
    return (
      <CoachLayout>
        <UploadAssignDesktop id={id!} navigate={navigate} />
      </CoachLayout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Toewijzen" onBack={() => navigate(-1)} />

      <p className="mt-4 text-xs font-semibold text-muted">VOOR WIE</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
        {groups.map((g) => (
          <label key={g.id} className="flex items-center justify-between p-3">
            <span>
              <span className="block font-semibold">{g.name}</span>
              <span className="block text-xs text-muted">Groep · {g.memberCount} atleten</span>
            </span>
            <input type="radio" name="group" checked={groupId === g.id} onChange={() => setGroupId(g.id)} className="h-5 w-5 accent-ink" />
          </label>
        ))}
      </div>

      <p className="mt-4 text-xs font-semibold text-muted">PERIODE (OPTIONEEL)</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <InputField label="Van" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        <InputField label="Tot en met" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
      </div>

      <p className="mt-4 text-xs font-semibold text-muted">ZICHTBAAR VOOR ATLETEN</p>
      <div className="mt-2 flex overflow-hidden rounded-lg border border-line">
        {(['direct', 'concept'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTiming(t)}
            className={`flex-1 py-2 text-sm font-semibold ${timing === t ? 'bg-ink text-white' : 'bg-white'}`}
          >
            {t === 'direct' ? 'Direct' : 'Als concept'}
          </button>
        ))}
      </div>

      <label className="mt-4 flex items-center justify-between rounded-lg bg-card p-3">
        <span className="text-sm">Stuur een melding</span>
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-5 w-5 accent-ink" />
      </label>

      {done !== null && <p className="mt-4 text-sm font-semibold text-success">{done} trainingen aangemaakt.</p>}

      <Button variant="primary" className="mt-6 w-full" disabled={saving || !groupId} onClick={publish}>
        Publiceren
      </Button>
    </div>
  )
}
