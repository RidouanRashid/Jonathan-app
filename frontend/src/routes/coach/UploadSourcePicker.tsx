import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { apiFetch } from '../../lib/api'
import { parseSpreadsheetFile } from '../../lib/parseSpreadsheet'
import { CoachLayout } from './CoachLayout'
import { UploadSourceDesktop } from './UploadSourceDesktop'
import { useIsDesktop } from '../../lib/useIsDesktop'

interface UploadSummary {
  id: number
  filename: string
  status: string
  totalTrainings: number
}

const SOURCES = [
  { key: 'excel', title: 'Excel of CSV', subtitle: 'Beste herkenning, ook meerdere weken', accept: '.xlsx,.xls,.csv' },
  { key: 'pdf', title: 'PDF', subtitle: 'Tabellen en tekst worden gelezen', accept: '.pdf' },
  { key: 'foto', title: 'Foto van papieren schema', subtitle: 'Maak een foto of kies uit je galerij', accept: 'image/*' },
] as const

// Figma 2.10 "Uploaden – bron kiezen" (node 11:280).
export function UploadSourcePicker() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [uploads, setUploads] = useState<UploadSummary[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pastedText, setPastedText] = useState('')
  const [showPaste, setShowPaste] = useState(false)
  const [notRecognized, setNotRecognized] = useState<string | null>(null)
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    apiFetch<{ uploads: UploadSummary[] }>('/uploads').then((res) => setUploads(res.uploads.slice(0, 2)))
  }, [])

  async function handleExcel(file: File) {
    const rows = await parseSpreadsheetFile(file)
    const res = await apiFetch<{ id: number }>('/uploads', {
      method: 'POST',
      body: JSON.stringify({ source_type: file.name.endsWith('.csv') ? 'csv' : 'excel', filename: file.name, rows }),
    })
    navigate(`/upload/${res.id}/verwerken`)
  }

  async function handleFile(sourceKey: 'pdf' | 'foto', file: File) {
    const form = new FormData()
    form.append('file', file)
    form.append('source_type', sourceKey)
    const res = await fetch('/api/uploads', { method: 'POST', body: form, credentials: 'include' })
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new Error(body?.error ?? 'upload_failed')
    }
    const data = await res.json()
    navigate(`/upload/${data.id}/verwerken`)
  }

  async function onPick(sourceKey: (typeof SOURCES)[number]['key'], file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      if (sourceKey === 'excel') await handleExcel(file)
      else await handleFile(sourceKey, file)
    } catch (e) {
      if (e instanceof Error && e.message === 'not_recognized') {
        setNotRecognized(file.name)
      } else {
        setError(e instanceof Error && e.message === 'ocr_not_available' ? 'OCR is niet beschikbaar. Gebruik "Tekst plakken".' : 'Verwerken is mislukt.')
      }
      setBusy(false)
    }
  }

  async function submitPastedText() {
    if (!pastedText.trim()) return
    setBusy(true)
    try {
      const res = await apiFetch<{ id: number }>('/uploads', {
        method: 'POST',
        body: JSON.stringify({ source_type: 'tekst', text: pastedText }),
      })
      navigate(`/upload/${res.id}/verwerken`)
    } finally {
      setBusy(false)
    }
  }

  if (isDesktop) {
    return (
      <CoachLayout>
        <UploadSourceDesktop navigate={navigate} />
      </CoachLayout>
    )
  }

  // 2.19 "Uploaden – niet herkend" (node 251:2848): PDF/foto leverden 0 herkende regels op —
  // zie UploadController::create()'s `not_recognized`-check. Blijft een state van dit scherm
  // i.p.v. een eigen route, zelfde patroon als andere in-flow foutstaten in deze app.
  if (notRecognized) {
    return (
      <div className="flex min-h-screen flex-col bg-bg px-6 pb-6 text-ink">
        <TopBar title="Uploaden" subtitle={notRecognized} onBack={() => setNotRecognized(null)} />

        <div className="mt-2 flex flex-1 flex-col items-center gap-3 text-center">
          <div className="flex size-[72px] items-center justify-center rounded-[22px] bg-accent-soft">
            <span aria-hidden="true" className="text-2xl">
              ⬆
            </span>
          </div>
          <h1 className="font-heading text-xl font-bold">Dit konden we niet lezen</h1>
          <p className="text-sm text-muted-2">De foto is te donker en het schema staat schuin.</p>
        </div>

        <div className="mt-4 divide-y divide-divider rounded-lg bg-card">
          <p className="p-3 text-sm font-semibold">Fotografeer recht van boven, met goed licht</p>
          <p className="p-3 text-sm font-semibold">Excel of PDF werkt het best</p>
          <p className="p-3 text-sm font-semibold">Of vul de training zelf in</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/training/nieuw')}
          className="mt-4 h-[50px] w-full rounded-[14px] border border-border text-sm font-bold"
        >
          Zelf invullen
        </button>

        <button
          type="button"
          onClick={() => setNotRecognized(null)}
          className="mt-3 h-[50px] w-full rounded-[14px] bg-accent text-sm font-bold text-white"
        >
          Ander bestand kiezen
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Schema uploaden" onBack={() => navigate(-1)} />

      {error && <p className="mt-3 text-sm text-accent">{error}</p>}

      <p className="mt-4 text-xs font-semibold text-muted">OF KIES EEN BRON</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
        {SOURCES.map((source) => (
          <div key={source.key}>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputs.current[source.key]?.click()}
              className="block w-full p-3 text-left"
            >
              <span className="block font-semibold">{source.title}</span>
              <span className="block text-xs text-muted">{source.subtitle}</span>
            </button>
            <input
              ref={(el) => {
                fileInputs.current[source.key] = el
              }}
              type="file"
              accept={source.accept}
              className="hidden"
              onChange={(e) => onPick(source.key, e.target.files?.[0])}
            />
          </div>
        ))}
        <button type="button" onClick={() => setShowPaste((v) => !v)} className="block w-full p-3 text-left">
          <span className="block font-semibold">Tekst plakken</span>
          <span className="block text-xs text-muted">Bijv. uit WhatsApp of een notitie</span>
        </button>
      </div>

      {showPaste && (
        <div className="mt-3">
          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            rows={5}
            placeholder={'300m 4x 42-43s 5:00\nBack squat 4x3 85% 1RM 2:00'}
            className="w-full rounded-lg border border-line bg-white p-3 text-sm"
          />
          <button
            type="button"
            disabled={busy || !pastedText.trim()}
            onClick={submitPastedText}
            className="mt-2 w-full rounded-[14px] bg-accent py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            Verwerken
          </button>
        </div>
      )}

      {uploads.length > 0 && (
        <section className="mt-6">
          <p className="text-xs font-semibold text-muted">EERDERE UPLOADS</p>
          <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
            {uploads.map((u) => (
              <button key={u.id} type="button" onClick={() => navigate('/upload/beheren')} className="block w-full p-3 text-left">
                <span className="block font-semibold">{u.filename}</span>
                <span className="block text-xs text-muted">{u.totalTrainings} trainingen · {u.status}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
