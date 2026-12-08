import { useNavigate } from 'react-router-dom'
import { TopBar } from '../components/TopBar'
import { useAuth } from '../lib/AuthContext'
import { useIsDesktop } from '../lib/useIsDesktop'
import { HelpContactDesktop } from './HelpContactDesktop'
import { CoachLayout } from './coach/CoachLayout'
import { AthleteLayout } from './athlete/AthleteLayout'

const FAQS = [
  'Hoe rond ik een training snel af?',
  'Mijn coach staat er niet in',
  'Hoe werken percentages en PR’s?',
  'Wie ziet mijn klachten?',
]

// Figma 5.23 "Help & contact" — gedeeld tussen coach en atleet (geen rol-specifieke inhoud
// gevonden in het Figma-onderzoek).
export function HelpContact() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isDesktop = useIsDesktop()

  if (isDesktop) {
    const Layout = user?.isCoach ? CoachLayout : AthleteLayout
    return (
      <Layout>
        <HelpContactDesktop navigate={navigate} />
      </Layout>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Help & contact" onBack={() => navigate(-1)} />

      <p className="mt-4 text-xs font-semibold text-muted">VEELGESTELDE VRAGEN</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
        {FAQS.map((q) => (
          <details key={q} className="group p-3">
            <summary className="cursor-pointer list-none font-semibold">{q}</summary>
          </details>
        ))}
      </div>

      <p className="mt-6 text-xs font-semibold text-muted">CONTACT</p>
      <div className="mt-2 divide-y divide-divider rounded-lg bg-card">
        <a href="mailto:hallo@coachatleet.nl" className="block p-3">
          <span className="block font-semibold">Mail ons</span>
          <span className="block text-xs text-muted">Antwoord binnen 1 werkdag</span>
        </a>
        <a href="mailto:hallo@coachatleet.nl?subject=Probleem" className="block p-3">
          <span className="block font-semibold">Probleem melden</span>
          <span className="block text-xs text-muted">Met een schermafbeelding erbij</span>
        </a>
      </div>

      <p className="mt-6 text-center text-xs text-muted">Coach Atleet · versie 1.0</p>
    </div>
  )
}
