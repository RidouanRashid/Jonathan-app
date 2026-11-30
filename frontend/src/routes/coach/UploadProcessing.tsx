import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'

const STEPS = ['Bestand geüpload', 'Tabellen en tekst gelezen', 'Trainingen herkennen', 'Controleren door jou']

// Figma 2.11 "Uploaden – verwerken" (node 11:359). De API verwerkt synchroon (zie
// UploadController) — dit scherm is dus een korte overgangsanimatie, geen echte polling.
export function UploadProcessing() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 350)
    const timeout = setTimeout(() => navigate(`/upload/${id}/controleren`, { replace: true }), 1400)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [id])

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Schema uploaden" subtitle="Bezig met lezen…" onBack={() => navigate(-1)} />

      <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-chip">
        <div className="h-full bg-accent transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <div className="mt-6 divide-y divide-divider rounded-lg bg-card">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-3 p-3">
            <span aria-hidden="true">{i < step ? '✓' : i === step ? '…' : '○'}</span>
            <span className="text-sm">{label}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg bg-success-soft p-3 text-sm text-success-text">
        Wij plaatsen nog niets bij je atleten. Jij controleert eerst alles.
      </div>
    </div>
  )
}
