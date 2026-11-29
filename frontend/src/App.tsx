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

        {/* Nog niet gebouwd — volgt in latere secties van fase 1 */}
        <Route path="/vandaag" element={<Placeholder title="Vandaag" section="sectie 4 (atleet)" />} />
        <Route path="/overzicht" element={<Placeholder title="Overzicht" section="sectie 2 (coach)" />} />

        <Route path="*" element={<Welcome />} />
      </Routes>
    </AuthProvider>
  )
}
