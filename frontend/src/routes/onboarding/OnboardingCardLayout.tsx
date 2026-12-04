import type { ReactNode } from 'react'

// Gedeeld scherm voor 9.1/9.2/9.4 (Leeftijd, Toestemming klachten, Meldingen toestaan):
// gecentreerde kaart op de gewone achtergrond, geen Sidebar — dit is nog vóór het einde van
// onboarding, er bestaat nog geen groep/profiel-context om een zijbalk voor te tonen.
export function OnboardingCardLayout({ step, title, children }: { step: string; title: string; children: ReactNode }) {
  return (
    <div className="flex h-screen items-center justify-center bg-bg px-7 text-ink">
      <div className="flex w-[560px] flex-col gap-3.5 rounded-[20px] border border-line bg-card p-8">
        <p className="text-[13px] font-semibold text-muted-2">{step}</p>
        <h1 className="font-heading text-3xl font-bold">{title}</h1>
        {children}
      </div>
    </div>
  )
}
