import { useRef, useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'
import { parseSpreadsheetFile } from '../../lib/parseSpreadsheet'

const RECOGNIZED_COLUMNS = ['Datum en tijd', 'Oefening', 'Volume (bijv. 4×300m of 4×3)', 'Intensiteit (tijd, %, kg of RPE)', 'Rust']

// 8.14 "Uploaden" (node 202:2501): laptop/web legt een sleep-hierheen-vlak neer i.p.v. de
// mobiele "kies een bron"-lijst, met een rechterpaneel dat de verwerkingsstatus + de
// herkende kolommen toont. Hergebruikt dezelfde /uploads-POST en parseSpreadsheetFile als
// UploadSourcePicker.tsx — verwerking is en blijft synchroon (zie code-comment daar), dus
// geen specifiek %-cijfer tonen zoals Figma's mockup suggereert, alleen een onbepaalde
// voortgangsbalk terwijl het bezig is.
export function UploadSourceDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notRecognized, setNotRecognized] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [showPaste, setShowPaste] = useState(false)
  const [pastedText, setPastedText] = useState('')
  const excelInput = useRef<HTMLInputElement>(null)
  const pdfInput = useRef<HTMLInputElement>(null)
  const fotoInput = useRef<HTMLInputElement>(null)

  async function handleExcel(file: File) {
    setFileName(file.name)
    const rows = await parseSpreadsheetFile(file)
    const res = await apiFetch<{ id: number }>('/uploads', {
      method: 'POST',
      body: JSON.stringify({ source_type: file.name.endsWith('.csv') ? 'csv' : 'excel', filename: file.name, rows }),
    })
    navigate(`/upload/${res.id}/verwerken`)
  }

  async function handleFile(sourceKey: 'pdf' | 'foto', file: File) {
    setFileName(file.name)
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

  async function process(file: File) {
    setBusy(true)
    setError(null)
    setNotRecognized(null)
    try {
      const isExcelLike = /\.(xlsx|xls|csv)$/i.test(file.name)
      if (isExcelLike) await handleExcel(file)
      else if (file.type === 'application/pdf') await handleFile('pdf', file)
      else await handleFile('foto', file)
    } catch (e) {
      // 8.31 "Upload – niet herkend" (geen eigen node gevonden; zelfde state als mobiel's
      // 2.19, nu ook hier i.p.v. de generieke "Verwerken is mislukt." eronder).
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
    setFileName('Geplakte tekst')
    try {
      const res = await apiFetch<{ id: number }>('/uploads', { method: 'POST', body: JSON.stringify({ source_type: 'tekst', text: pastedText }) })
      navigate(`/upload/${res.id}/verwerken`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">Excel of CSV met je schema</p>
          <h1 className="font-heading text-[28px] font-bold">Schema uploaden</h1>
        </div>
        <Button variant="outline" onClick={() => navigate('/upload/beheren')}>
          Eerdere uploads
        </Button>
      </div>

      {error && <p className="text-sm text-accent">{error}</p>}

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            const file = e.dataTransfer.files[0]
            if (file && !busy) process(file)
          }}
          className={`flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-[18px] py-4 ${
            dragOver ? 'border-accent bg-accent-soft' : 'border-border bg-bg'
          }`}
        >
          <span className="text-[44px]" aria-hidden="true">
            ⬆️
          </span>
          <p className="font-heading text-xl font-bold">Sleep je bestand hierheen</p>
          <p className="text-[13px] text-muted">of</p>
          <Button variant="primary" disabled={busy} onClick={() => excelInput.current?.click()}>
            Bestand kiezen
          </Button>
          <p className="text-xs text-muted">Excel (.xlsx) of CSV · max 5 MB</p>
          <input
            ref={excelInput}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && process(e.target.files[0])}
          />

          <div className="mt-4 flex gap-4">
            <button type="button" disabled={busy} className="text-[13px] font-bold text-accent" onClick={() => pdfInput.current?.click()}>
              Of upload een PDF
            </button>
            <button type="button" disabled={busy} className="text-[13px] font-bold text-accent" onClick={() => fotoInput.current?.click()}>
              Of een foto
            </button>
            <button type="button" disabled={busy} className="text-[13px] font-bold text-accent" onClick={() => setShowPaste((v) => !v)}>
              Of tekst plakken
            </button>
          </div>
          <input ref={pdfInput} type="file" accept=".pdf" className="hidden" onChange={(e) => e.target.files?.[0] && process(e.target.files[0])} />
          <input ref={fotoInput} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && process(e.target.files[0])} />

          {showPaste && (
            <div className="mt-2 w-full max-w-[420px]">
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                rows={4}
                placeholder={'300m 4x 42-43s 5:00\nBack squat 4x3 85% 1RM 2:00'}
                className="w-full rounded-lg border border-line bg-card p-3 text-sm"
              />
              <Button variant="primary" className="mt-2 w-full" disabled={busy || !pastedText.trim()} onClick={submitPastedText}>
                Verwerken
              </Button>
            </div>
          )}
        </div>

        <div className="flex w-[420px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          {notRecognized ? (
            <>
              <div className="flex items-center gap-2.5">
                <div className="flex size-[44px] items-center justify-center rounded-[14px] bg-accent-soft">
                  <span aria-hidden="true">⬆</span>
                </div>
                <span className="min-w-0 flex-1">
                  <h1 className="font-heading text-base font-bold">Dit konden we niet lezen</h1>
                  <span className="block truncate text-xs text-muted">{notRecognized}</span>
                </span>
              </div>
              <p className="text-sm text-muted-2">De foto is te donker en het schema staat schuin.</p>
              <div className="flex flex-col divide-y divide-divider rounded-xl border border-line">
                <p className="p-3 text-[13px] font-semibold">Fotografeer recht van boven, met goed licht</p>
                <p className="p-3 text-[13px] font-semibold">Excel of PDF werkt het best</p>
                <p className="p-3 text-[13px] font-semibold">Of vul de training zelf in</p>
              </div>
              <Button variant="outline" onClick={() => navigate('/training/nieuw')}>
                Zelf invullen
              </Button>
              <p className="text-center text-xs text-muted">Sleep hiernaast een ander bestand om opnieuw te proberen.</p>
            </>
          ) : (
            <>
              <p className="font-heading text-base font-bold">{busy ? 'Bezig met lezen' : 'Klaar om te beginnen'}</p>
              {busy && fileName && (
                <>
                  <div className="flex items-center gap-2.5">
                    <span aria-hidden="true">📄</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{fileName}</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-chip">
                    <div className="h-2 w-1/2 animate-pulse rounded-full bg-accent" />
                  </div>
                </>
              )}
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Deze kolommen herkent de app</p>
              {RECOGNIZED_COLUMNS.map((col) => (
                <p key={col} className="text-[13px] text-ink-2">
                  ✓ {col}
                </p>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
