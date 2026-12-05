import type { useNavigate } from 'react-router-dom'
import { Tag } from '../../components/Tag'
import { Button } from '../../components/Button'
import { apiFetch } from '../../lib/api'

interface HistoryItem {
  id: number
  bodyLocation: string
  side: string
  painLevel: number
  createdAt: string
  acknowledgedAt: string | null
}
interface Detail {
  id: number
  athleteId: number
  athleteName: string
  bodyLocation: string
  side: string
  painLevel: number
  kind: string | null
  createdAt: string
  acknowledgedAt: string
  trainingTitle: string | null
  trainingDate: string | null
  upcomingTrainings: Array<{ id: number; title: string; date: string; status: string }>
  history: HistoryItem[]
}

// 8.19 Klachtmelding (node 203:2259): 3 kolommen — Melding, "Eerder bij Sanne" (historie,
// nieuw: `ComplaintController::show()` geeft nu ook de atleets andere klachten terug) en
// Opvolgen. Figma's "Markeer als besproken"-knop is hier status-tekst i.p.v. een knop: het
// openen van deze pagina zet `acknowledged_at` al automatisch (bestaand gedrag, zie
// AthleteController's "has_new_complaint"), een losse knop zou altijd een no-op zijn.
// Figma's "Rest van de week afmelden" is niet gebouwd: er bestaat nergens een coach-kant
// bulk-afmeld-endpoint (alleen de atleet kan zichzelf afmelden, 1 training per keer).
// Figma's "na 4 dagen weg"/"na 1 week weg"-duur in de historie is niet gebouwd: er wordt
// nergens een "opgelost op"-datum bijgehouden, alleen `acknowledged_at`.
// Bugfix: de mobiele ComplaintDetail.tsx gebruikte een niet-bestaand `onset`-veld (de kolom
// heette ooit zo, migratie 016 hernoemde 'm naar `kind` en maakte 'm een 6-waarden-enum) —
// "Soort" toonde daardoor altijd stilletjes "Geleidelijk". Hier en in de mobiele versie
// gefixt naar het echte `kind`-veld met alle 6 labels.
const KIND_LABEL: Record<string, string> = {
  plotseling: 'Plotseling',
  stijfheid: 'Stijfheid',
  kramp: 'Kramp',
  zeurend: 'Zeurend',
  oude_blessure: 'Oude blessure',
  weet_niet: 'Weet ik niet',
}

export function ComplaintDetailDesktop({
  data,
  navigate,
}: {
  data: Detail
  navigate: ReturnType<typeof useNavigate>
}) {
  const highRisk = data.painLevel >= 6 && data.kind === 'plotseling'

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">
            {[data.athleteName, data.trainingDate ? new Date(data.trainingDate).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }) : null, data.trainingTitle]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <h1 className="font-heading text-[28px] font-bold">Klachtmelding</h1>
        </div>
        <Button
          variant="outline"
          onClick={async () => {
            const chat = await apiFetch<{ chatId: number }>(`/chats/with/${data.athleteId}`)
            navigate(`/chat/${chat.chatId}`)
          }}
        >
          Bericht sturen
        </Button>
        <Button variant="primary" onClick={() => navigate('/planning')}>
          Training aanpassen
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex w-[520px] shrink-0 flex-col gap-3.5 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Melding</p>
          {highRisk && (
            <div className="rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] leading-[18px] text-danger">
              Pijn {data.painLevel}/10 en plotseling ontstaan. {data.athleteName.split(' ')[0]} kreeg het advies een fysio of huisarts te bellen.
            </div>
          )}
          <p className="font-heading text-[30px] font-bold">
            {data.bodyLocation}
            {data.side !== 'n.v.t.' ? ` ${data.side}` : ''}
          </p>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Pijn</p>
            <div className="mt-1.5 flex gap-1.5">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <div
                  key={n}
                  className={`flex h-9 flex-1 items-center justify-center rounded-lg text-xs font-bold ${n <= data.painLevel ? 'bg-accent text-white' : 'bg-chip text-muted'}`}
                >
                  {n}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col divide-y divide-divider border-t border-divider">
            <div className="py-2.5">
              <p className="text-sm font-semibold">Ontstaan</p>
              <p className="text-xs text-muted">{data.kind ? KIND_LABEL[data.kind] ?? data.kind : '—'}</p>
            </div>
          </div>
          {data.upcomingTrainings.length > 0 && (
            <section>
              <p className="text-xs font-semibold text-muted">GEVOLGEN VOOR PLANNING</p>
              <div className="mt-1.5 flex flex-col divide-y divide-divider rounded-xl border border-line">
                {data.upcomingTrainings.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigate(`/training/${t.id}/bewerken`)}
                    className="flex items-center justify-between p-3 text-left"
                  >
                    <span className="text-sm">
                      {t.date} · {t.title}
                    </span>
                    <Tag label="Aanpassen?" variant="accent" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Eerder bij {data.athleteName.split(' ')[0]}</p>
          {data.history.length === 0 && <p className="text-sm text-muted">Geen eerdere klachten.</p>}
          <div className="flex flex-col divide-y divide-divider">
            {data.history.map((h) => (
              <div key={h.id} className="flex items-center gap-2.5 py-2.5">
                <div className="flex-1">
                  <p className="text-sm font-semibold">
                    {h.bodyLocation}
                    {h.side !== 'n.v.t.' ? ` · ${h.side}` : ''} · {h.painLevel}/10
                  </p>
                  <p className="text-xs text-muted">{new Date(h.createdAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}</p>
                </div>
                <Tag label={h.acknowledgedAt ? 'Besproken' : 'Open'} variant={h.acknowledgedAt ? 'neutral' : 'accent'} />
              </div>
            ))}
          </div>
        </div>

        <div className="flex w-[380px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Opvolgen</p>
          <div className="rounded-xl bg-bg px-3 py-2.5 text-[13px] leading-[18px] text-muted-2">
            Alleen coaches van {data.athleteName.split(' ')[0]} zien klachtgegevens.
          </div>
          <p className="text-sm text-muted">
            Besproken op {new Date(data.acknowledgedAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}
          </p>
        </div>
      </div>
    </div>
  )
}
