import type { ReactNode } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './lib/AuthContext'
import { ComponentsPage } from './dev/ComponentsPage'
import { Welcome } from './routes/onboarding/Welcome'
import { Register } from './routes/onboarding/Register'
import { Login } from './routes/onboarding/Login'
import { QuickUnlock } from './routes/onboarding/QuickUnlock'
import { Age } from './routes/onboarding/Age'
import { HealthConsent } from './routes/onboarding/HealthConsent'
import { ParentConsentPending } from './routes/onboarding/ParentConsentPending'
import { WachtenOpGoedkeuringClub } from './routes/onboarding/WachtenOpGoedkeuringClub'
import { ParentConsentConfirm } from './routes/onboarding/ParentConsentConfirm'
import { NotificationsPrompt } from './routes/onboarding/NotificationsPrompt'
import { ForgotPassword } from './routes/onboarding/ForgotPassword'
import { CheckEmail } from './routes/onboarding/CheckEmail'
import { FindCoach } from './routes/onboarding/FindCoach'
import { RequireCoach, RequireAthlete, RequireUser } from './lib/RequireAuth'
import { Overview } from './routes/coach/Overview'
import { WeekPlanning } from './routes/coach/WeekPlanning'
import { Athletes } from './routes/coach/Athletes'
import { AthleteProfile as CoachViewOfAthlete } from './routes/coach/AthleteProfile'
import { Completions } from './routes/coach/Completions'
import { CompletionDetail } from './routes/coach/CompletionDetail'
import { ComplaintDetail } from './routes/coach/ComplaintDetail'
import { Presence } from './routes/coach/Presence'
import { Chats } from './routes/coach/Chats'
import { ChatThread } from './routes/coach/ChatThread'
import { LinkRequests } from './routes/coach/LinkRequests'
import { GroupManage } from './routes/coach/GroupManage'
import { InviteAthletes } from './routes/coach/InviteAthletes'
import { GroupMessage } from './routes/coach/GroupMessage'
import { TemplatePicker } from './routes/coach/TemplatePicker'
import { TrainingEditor } from './routes/coach/TrainingEditor'
import { AthleteOverride } from './routes/coach/AthleteOverride'
import { UploadSourcePicker } from './routes/coach/UploadSourcePicker'
import { UploadProcessing } from './routes/coach/UploadProcessing'
import { UploadReview } from './routes/coach/UploadReview'
import { UploadAssign } from './routes/coach/UploadAssign'
import { UploadManage } from './routes/coach/UploadManage'
import { WeekCopy } from './routes/coach/WeekCopy'
import { Vandaag } from './routes/athlete/Vandaag'
import { Week } from './routes/athlete/Week'
import { PreviousTrainings } from './routes/athlete/PreviousTrainings'
import { TrainingReview } from './routes/athlete/TrainingReview'
import { SignOff } from './routes/athlete/SignOff'
import { ComplaintVooraf } from './routes/athlete/ComplaintVooraf'
import { FillPr } from './routes/athlete/FillPr'
import { AthleteChats } from './routes/athlete/AthleteChats'
import { Afronden } from './routes/athlete/Afronden'
import { NogInvullen } from './routes/athlete/NogInvullen'
import { AfrondingWijzigen } from './routes/athlete/AfrondingWijzigen'
import { MyPrs } from './routes/athlete/MyPrs'
import { Progressie } from './routes/athlete/Progressie'
import { WedstrijdAfronden } from './routes/athlete/WedstrijdAfronden'
import { NieuwPr } from './routes/athlete/NieuwPr'
import { OpgeslagenOffline } from './routes/athlete/OpgeslagenOffline'
import { AddToMessage } from './routes/AddToMessage'
import { TrainingPicker } from './routes/TrainingPicker'
import { ProfileRouter } from './routes/ProfileRouter'
import { ClubManagement } from './routes/coach/ClubManagement'
import { PrivacyRouter } from './routes/PrivacyRouter'
import { AccountDelete } from './routes/AccountDelete'
import { LoginBeveiliging } from './routes/LoginBeveiliging'
import { HelpContact } from './routes/HelpContact'
import { MyData } from './routes/MyData'
import { Settings } from './routes/athlete/Settings'

function AnyUser({ children }: { children: ReactNode }) {
  return <RequireUser>{children}</RequireUser>
}

function Coach({ children }: { children: ReactNode }) {
  return <RequireCoach>{children}</RequireCoach>
}

function Athlete({ children }: { children: ReactNode }) {
  return <RequireAthlete>{children}</RequireAthlete>
}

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
        <Route path="/onboarding/toestemming-onder-16" element={<ParentConsentPending />} />
        <Route path="/onboarding/goedkeuring-club" element={<WachtenOpGoedkeuringClub />} />
        <Route path="/onboarding/meldingen" element={<NotificationsPrompt />} />
        <Route path="/wachtwoord-vergeten" element={<ForgotPassword />} />
        <Route path="/wachtwoord-vergeten/verzonden" element={<CheckEmail />} />
        <Route path="/toestemming-ouder" element={<ParentConsentConfirm />} />
        <Route path="/coach-zoeken" element={<FindCoach />} />

        {/* Sectie 2 — coach: plannen & uploaden (zie docs/screens.md) */}
        <Route path="/overzicht" element={<Coach><Overview /></Coach>} />
        <Route path="/planning" element={<Coach><WeekPlanning /></Coach>} />

        {/* Sectie 3 — coach: opvolgen & atleten (zie docs/screens.md) */}
        <Route path="/atleten" element={<Coach><Athletes /></Coach>} />
        <Route path="/atleet/:id" element={<Coach><CoachViewOfAthlete /></Coach>} />
        <Route path="/afrondingen" element={<Coach><Completions /></Coach>} />
        <Route path="/afronding/:id" element={<Coach><CompletionDetail /></Coach>} />
        <Route path="/klacht/:id" element={<Coach><ComplaintDetail /></Coach>} />
        <Route path="/presentie" element={<Coach><Presence /></Coach>} />
        <Route path="/chats" element={<Coach><Chats /></Coach>} />
        <Route path="/chat/:id" element={<RequireUser><ChatThread /></RequireUser>} />
        <Route path="/chat/toevoegen" element={<RequireUser><AddToMessage /></RequireUser>} />
        <Route path="/chat/training-koppelen" element={<RequireUser><TrainingPicker /></RequireUser>} />
        <Route path="/koppelverzoeken" element={<Coach><LinkRequests /></Coach>} />
        <Route path="/groep/nieuw" element={<Coach><GroupManage /></Coach>} />
        <Route path="/groep/:id/beheren" element={<Coach><GroupManage /></Coach>} />
        <Route path="/groep/:id/uitnodigen" element={<Coach><InviteAthletes /></Coach>} />
        <Route path="/bericht-aan-groep" element={<Coach><GroupMessage /></Coach>} />
        <Route path="/planning/sjabloon-kiezen" element={<Coach><TemplatePicker /></Coach>} />
        <Route path="/training/nieuw" element={<Coach><TrainingEditor /></Coach>} />
        <Route path="/training/:id/bewerken" element={<Coach><TrainingEditor /></Coach>} />
        <Route path="/training/:id/aanpassen/:athleteId" element={<Coach><AthleteOverride /></Coach>} />
        <Route path="/upload" element={<Coach><UploadSourcePicker /></Coach>} />
        <Route path="/upload/:id/verwerken" element={<Coach><UploadProcessing /></Coach>} />
        <Route path="/upload/:id/controleren" element={<Coach><UploadReview /></Coach>} />
        <Route path="/upload/:id/toewijzen" element={<Coach><UploadAssign /></Coach>} />
        <Route path="/upload/beheren" element={<Coach><UploadManage /></Coach>} />
        <Route path="/planning/week-kopieren" element={<Coach><WeekCopy /></Coach>} />

        {/* Sectie 4 — atleet: vóór de training (zie docs/screens.md) */}
        <Route path="/vandaag" element={<Athlete><Vandaag /></Athlete>} />
        <Route path="/week" element={<Athlete><Week /></Athlete>} />
        <Route path="/week/eerder" element={<Athlete><PreviousTrainings /></Athlete>} />
        <Route path="/training/:id/terugkijken" element={<Athlete><TrainingReview /></Athlete>} />
        <Route path="/afmelden" element={<Athlete><SignOff /></Athlete>} />
        <Route path="/klacht/vooraf" element={<Athlete><ComplaintVooraf /></Athlete>} />
        <Route path="/pr/invullen" element={<Athlete><FillPr /></Athlete>} />
        <Route path="/chat" element={<Athlete><AthleteChats /></Athlete>} />

        {/* Sectie 5 — atleet: ná de training (zie docs/screens.md) */}
        <Route path="/afronden/:trainingId" element={<Athlete><Afronden /></Athlete>} />
        <Route path="/afronden/opgeslagen" element={<Athlete><OpgeslagenOffline /></Athlete>} />
        <Route path="/afronding/:trainingId/wijzigen" element={<Athlete><AfrondingWijzigen /></Athlete>} />
        <Route path="/nog-invullen" element={<Athlete><NogInvullen /></Athlete>} />
        <Route path="/instellingen" element={<Athlete><Settings /></Athlete>} />
        <Route path="/prs" element={<Athlete><MyPrs /></Athlete>} />
        <Route path="/progressie" element={<Athlete><Progressie /></Athlete>} />
        <Route path="/wedstrijd/afronden/:trainingId" element={<Athlete><WedstrijdAfronden /></Athlete>} />
        <Route path="/pr/nieuw" element={<Athlete><NieuwPr /></Athlete>} />

        {/* Gedeeld tussen coach en atleet (zie docs/screens.md) */}
        <Route path="/profiel" element={<AnyUser><ProfileRouter /></AnyUser>} />
        <Route path="/privacy" element={<AnyUser><PrivacyRouter /></AnyUser>} />
        <Route path="/privacy/mijn-gegevens" element={<AnyUser><MyData /></AnyUser>} />
        <Route path="/account/verwijderen" element={<AnyUser><AccountDelete /></AnyUser>} />
        <Route path="/beveiliging" element={<AnyUser><LoginBeveiliging /></AnyUser>} />
        <Route path="/clubbeheer" element={<Coach><ClubManagement /></Coach>} />
        <Route path="/help" element={<AnyUser><HelpContact /></AnyUser>} />

        <Route path="*" element={<Welcome />} />
      </Routes>
    </AuthProvider>
  )
}
