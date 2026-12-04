import type { ReactNode } from 'react'

const FEATURES = ['Schema’s plannen en uploaden', 'Afronden in één tik', 'Klachten direct bij je coach', 'Werkt op je telefoon én laptop']

// Gedeeld scherm voor 8.1 Inloggen, 8.2 Account aanmaken, 8.3 Wachtwoord vergeten en 8.4
// Check je mail (nodes 201:1695/201:1746/203:2025/206:2389): donker merkpaneel links (vast,
// identiek op alle 4) + gecentreerde formulierkaart rechts. Dit zijn de enige schermen zonder
// Sidebar — ze bestaan vóór/los van inloggen.
export function AuthSplitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen items-stretch bg-bg text-ink">
      <div className="flex w-[700px] shrink-0 flex-col gap-3.5 bg-ink px-16 py-20 text-white">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-accent">
          <span className="font-heading text-xl font-bold">CA</span>
        </div>
        <p className="font-heading text-[44px] font-bold">Coach Atleet</p>
        <p className="text-xl font-semibold text-accent-light">Plan vooraf. Evalueer achteraf.</p>
        {FEATURES.map((f) => (
          <p key={f} className="text-base text-on-dark-muted">
            ✓ {f}
          </p>
        ))}
      </div>
      <div className="flex flex-1 items-center justify-center overflow-y-auto p-10">
        <div className="flex w-[420px] flex-col gap-3">{children}</div>
      </div>
    </div>
  )
}
