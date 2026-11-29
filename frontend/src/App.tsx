import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './lib/AuthContext'
import { ComponentsPage } from './dev/ComponentsPage'
import { Welcome } from './routes/onboarding/Welcome'
import { Register } from './routes/onboarding/Register'
import { Login } from './routes/onboarding/Login'
import { QuickUnlock } from './routes/onboarding/QuickUnlock'
import { Age } from './routes/onboarding/Age'
import { HealthConsent } from './routes/onboarding/HealthConsent'
import { NotificationsPrompt } from './routes/onboarding/NotificationsPrompt'
import { ForgotPassword } from './routes/onboarding/ForgotPassword'
import { CheckEmail } from './routes/onboarding/CheckEmail'
import { FindCoach } from './routes/onboarding/FindCoach'
import { Placeholder } from './routes/Placeholder'
import { RequireCoach } from './lib/RequireAuth'
import { Overview } from './routes/coach/Overview'
import { WeekPlanning } from './routes/coach/WeekPlanning'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/dev/components" element={<ComponentsPage />} />

        {/* Sectie 1 — onboarding, inloggen & koppelen (zie docs/screens.md) */}
        <Route path="/welkom" element={<Welcome />} />
        <Route path="/registreren" element={<Register />} />
        <Route path="/inloggen" element={<Login />} />
        <Route path="/ontgrendelen" element={<QuickUnlock />} />
        <Route path="/onboarding/leeftijd" element={<Age />} />
        <Route path="/onboarding/toestemming-klachten" element={<HealthConsent />} />
        <Route path="/onboarding/meldingen" element={<NotificationsPrompt />} />
        <Route path="/wachtwoord-vergeten" element={<ForgotPassword />} />
        <Route path="/wachtwoord-vergeten/verzonden" element={<CheckEmail />} />
        <Route path="/coach-zoeken" element={<FindCoach />} />

        {/* Sectie 2 — coach: plannen & uploaden (zie docs/screens.md) */}
        <Route
          path="/overzicht"
          element={
            <RequireCoach>
              <Overview />
            </RequireCoach>
          }
        />
        <Route
          path="/planning"
          element={
            <RequireCoach>
              <WeekPlanning />
            </RequireCoach>
          }
        />

        {/* Nog niet gebouwd — volgt in latere secties van fase 1 */}
        <Route path="/vandaag" element={<Placeholder title="Vandaag" section="sectie 4 (atleet)" />} />
        <Route path="/planning/sjabloon-kiezen" element={<Placeholder title="Nieuwe training" section="sectie 2 (coach)" />} />
        <Route path="/planning/week-kiezen" element={<Placeholder title="Week kiezen" section="sectie 2 (coach)" />} />
        <Route path="/planning/week-kopieren" element={<Placeholder title="Week kopiëren" section="sectie 2 (coach)" />} />
        <Route path="/upload" element={<Placeholder title="Schema uploaden" section="sectie 2 (coach)" />} />
        <Route path="/training/:id/bewerken" element={<Placeholder title="Training bewerken" section="sectie 2 (coach)" />} />
        <Route path="/afrondingen" element={<Placeholder title="Afrondingen" section="sectie 3 (coach)" />} />
        <Route path="/koppelverzoeken" element={<Placeholder title="Koppelverzoeken" section="sectie 3 (coach)" />} />
        <Route path="/klacht/:id" element={<Placeholder title="Klachtmelding" section="sectie 3 (coach)" />} />

        <Route path="*" element={<Welcome />} />
      </Routes>
    </AuthProvider>
  )
}
