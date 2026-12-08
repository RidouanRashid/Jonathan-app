import { useState } from 'react'
import type { useNavigate } from 'react-router-dom'
import { Tag } from '../components/Tag'
import { Button } from '../components/Button'

const FAQS = [
  { q: 'Hoe rond ik snel af?', a: 'Tik op Vandaag op "Gedaan". Klaar.' },
  { q: 'Kan ik een afronding wijzigen?', a: 'Ja, tot 7 dagen na de training.' },
  { q: 'Wie ziet mijn klachten?', a: 'Alleen jouw coaches.' },
  { q: 'Ik zie geen training', a: 'Je coach heeft nog niets gepubliceerd.' },
  { q: 'Werkt het zonder internet?', a: 'Ja, alles wordt verstuurd zodra je weer online bent.' },
]

// 9.23 "Help & contact" (node 205:2836) — gedeeld tussen coach en atleet, net als mobiel's
// HelpContact.tsx. Figma's "Contact"-paneel toont een echt formulier (Onderwerp/Bericht +
// "Versturen"), maar er bestaat geen backend-endpoint voor contactberichten (mobiel
// gebruikt 2 losse `mailto:`-links). Hier worden de 2 velden gebruikt om een
// `mailto:`-link met vooraf ingevuld onderwerp/bericht te openen — geen nep-formulier,
// wél een echte verzend-actie, alleen via het al-bestaande mailto-mechanisme i.p.v. een
// nieuwe backend-mutatie.
export function HelpContactDesktop({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

  return (
    <div className="flex h-screen flex-col px-7 py-6 text-ink">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted-2">Profiel ›</p>
          <h1 className="font-heading text-[28px] font-bold">Help &amp; contact</h1>
        </div>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Terug
        </Button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 gap-4">
        <div className="flex flex-1 flex-col gap-1 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Veelgestelde vragen</p>
          <div className="flex flex-col divide-y divide-divider">
            {FAQS.map((f) => (
              <div key={f.q} className="py-2.5">
                <p className="text-sm font-semibold">{f.q}</p>
                <p className="text-xs text-muted">{f.a}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2.5 pt-2.5">
            <div className="flex-1">
              <p className="text-sm font-semibold">Vertrouwenspunt sport</p>
              <p className="text-xs text-muted">Centrum Veilige Sport · anoniem, ook voor ouders</p>
            </div>
            <Tag label="Hulp" variant="accent" />
          </div>
        </div>

        <div className="flex w-[480px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-card px-[18px] py-4">
          <p className="font-heading text-base font-bold">Contact</p>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-2">Onderwerp</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Vraag over afronden"
              className="h-12 rounded-xl border border-line bg-white px-3.5 text-[15px]"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-2">Bericht</span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Ik kan mijn tijden niet invullen…"
              rows={4}
              className="w-full rounded-xl border-[1.5px] border-ink bg-white p-3.5 text-sm"
            />
          </label>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              window.location.href = `mailto:hallo@coachatleet.nl?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
            }}
          >
            Versturen
          </Button>
          <div className="rounded-xl bg-bg px-3 py-2.5 text-[13px] text-muted-2">Je krijgt binnen 2 werkdagen antwoord per e-mail.</div>
        </div>
      </div>
    </div>
  )
}
