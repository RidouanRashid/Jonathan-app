import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { apiFetch } from '../../lib/api'

// Figma 3.14 "Privacy & account" (node 185:1691).
export function Privacy() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Privacy & account" onBack={() => navigate(-1)} />

      <section className="mt-4">
        <p className="text-xs font-semibold text-muted">JOUW GEGEVENS</p>
        <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
          <button type="button" onClick={() => navigate('/privacy/mijn-gegevens')} className="block w-full p-3 text-left">
            <span className="block font-semibold">Mijn gegevens bekijken</span>
            <span className="block text-xs text-muted">Wat de app over je bewaart</span>
          </button>
          <button
            type="button"
            onClick={() => apiFetch('/privacy/export', { method: 'POST' })}
            className="block w-full p-3 text-left"
          >
            <span className="block font-semibold">Gegevens downloaden</span>
            <span className="block text-xs text-muted">Alles als bestand, binnen 24 uur per mail</span>
          </button>
        </div>
      </section>

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">TOESTEMMINGEN</p>
        <div className="mt-2 rounded-lg bg-card p-3">
          <p className="font-semibold">Gezondheidsgegevens van atleten</p>
          <p className="text-xs text-muted">Je ziet klachten van je eigen atleten; zij bepalen wat er bewaard blijft</p>
        </div>
      </section>

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">ACCOUNT</p>
        <button
          type="button"
          onClick={() => navigate('/account/verwijderen')}
          className="mt-2 block w-full rounded-lg bg-card p-3 text-left"
        >
          <span className="block font-semibold text-accent">Account verwijderen</span>
          <span className="block text-xs text-muted">Je atleten worden ontkoppeld; hun eigen gegevens blijven van hen</span>
        </button>
      </section>
    </div>
  )
}
