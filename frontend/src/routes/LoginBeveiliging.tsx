import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../components/TopBar'
import { InputField } from '../components/InputField'
import { Button } from '../components/Button'
import { apiFetch, ApiError } from '../lib/api'
import { errorMessage } from '../lib/errors'
import { useAuth } from '../lib/AuthContext'
import { useIsDesktop } from '../lib/useIsDesktop'

// 5.24 "Inloggen & beveiliging" (`248:2777`) / 8.33 (coach web, `253:3682`) / 9.27 (atleet
// web, `254:3283`) / 3.16 "Tweestapsverificatie" (`251:2965`, verplicht voor coaches). Eén
// gedeeld bestand i.p.v. losse mobiel/desktop-componenten — desktop is hier een gecentreerde
// kaart, zelfde patroon als AccountDeleteDesktop.tsx, i.p.v. Figma's eigen 3-panelen-lijst in
// 9.26 na te bouwen (die bestaat al grotendeels los van dit scherm). Figma's "Ingelogd op"
// (apparaten/sessies) + "Overal anders uitloggen" zijn BEWUST niet gebouwd: er bestaat geen
// sessie/apparaat-tracking-infrastructuur in dit project (native PHP file-sessions, geen
// sessietabel) en die erbij bouwen is een aparte, grote architectuurverandering — hier zou
// alleen een neplijst met verzonnen apparaten getoond kunnen worden, en dat is precies wat
// CLAUDE.md verbiedt. 2FA is wel volledig echt (TOTP, RFC 6238, zie api/src/Totp.php).
export function LoginBeveiliging() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const { user, refresh } = useAuth()

  const [newEmail, setNewEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailSaved, setEmailSaved] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSaved, setPasswordSaved] = useState(false)

  const [setupOpen, setSetupOpen] = useState(false)
  const [secret, setSecret] = useState<string | null>(null)
  const [otpauthUrl, setOtpauthUrl] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [twoFactorError, setTwoFactorError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!user) return null

  async function saveEmail() {
    setEmailError(null)
    setEmailSaved(false)
    try {
      await apiFetch('/auth/email', { method: 'PUT', body: JSON.stringify({ email: newEmail, current_password: emailPassword }) })
      await refresh()
      setEmailSaved(true)
      setNewEmail('')
      setEmailPassword('')
    } catch (e) {
      setEmailError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    }
  }

  async function savePassword() {
    setPasswordError(null)
    setPasswordSaved(false)
    try {
      await apiFetch('/auth/password', { method: 'PUT', body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }) })
      setPasswordSaved(true)
      setCurrentPassword('')
      setNewPassword('')
    } catch (e) {
      setPasswordError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    }
  }

  async function startSetup() {
    setTwoFactorError(null)
    setBusy(true)
    try {
      const res = await apiFetch<{ secret: string; otpauthUrl: string }>('/auth/2fa/setup', { method: 'POST' })
      setSecret(res.secret)
      setOtpauthUrl(res.otpauthUrl)
      setSetupOpen(true)
    } catch (e) {
      setTwoFactorError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setBusy(false)
    }
  }

  async function confirmSetup() {
    setTwoFactorError(null)
    setBusy(true)
    try {
      await apiFetch('/auth/2fa/confirm', { method: 'POST', body: JSON.stringify({ code }) })
      await refresh()
      setSetupOpen(false)
      setCode('')
      setSecret(null)
    } catch (e) {
      setTwoFactorError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setBusy(false)
    }
  }

  async function disableTwoFactor() {
    setTwoFactorError(null)
    setBusy(true)
    try {
      await apiFetch('/auth/2fa/disable', { method: 'POST' })
      await refresh()
    } catch (e) {
      setTwoFactorError(e instanceof ApiError ? errorMessage(e.message) : 'Er ging iets mis.')
    } finally {
      setBusy(false)
    }
  }

  const content = (
    <>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Account</p>
      <div className="mt-2 flex flex-col gap-4 rounded-2xl border border-line bg-card p-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">E-mail wijzigen</p>
          <p className="text-xs text-muted">Huidig: {user.email}</p>
          <InputField label="Nieuw e-mailadres" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <InputField label="Huidig wachtwoord" type="password" value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} />
          {emailError && <p className="text-sm text-accent">{emailError}</p>}
          {emailSaved && <p className="text-sm text-success-text">E-mailadres gewijzigd.</p>}
          <Button variant="outline" onClick={saveEmail} disabled={!newEmail || !emailPassword}>
            Opslaan
          </Button>
        </div>

        <div className="flex flex-col gap-2 border-t border-divider pt-4">
          <p className="text-sm font-semibold">Wachtwoord wijzigen</p>
          {user.passwordChangedAt && (
            <p className="text-xs text-muted">
              Laatst gewijzigd {new Date(user.passwordChangedAt).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}
            </p>
          )}
          <InputField label="Huidig wachtwoord" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          <InputField label="Nieuw wachtwoord" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          {passwordError && <p className="text-sm text-accent">{passwordError}</p>}
          {passwordSaved && <p className="text-sm text-success-text">Wachtwoord gewijzigd.</p>}
          <Button variant="outline" onClick={savePassword} disabled={!currentPassword || !newPassword}>
            Opslaan
          </Button>
        </div>
      </div>

      <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-muted">Extra beveiliging</p>
      <div className="mt-2 flex flex-col gap-3 rounded-2xl border border-line bg-card p-4">
        <div>
          <p className="text-sm font-semibold">Tweestapsverificatie</p>
          <p className="text-xs text-muted">Een code uit je authenticator-app bij inloggen op een nieuw apparaat.</p>
        </div>

        {user.twoFactorEnabled ? (
          <>
            <p className="text-sm font-semibold text-success-text">Aan</p>
            {user.isCoach ? (
              <p className="text-xs text-muted">Verplicht voor coaches, kan niet worden uitgezet.</p>
            ) : (
              <Button variant="outline" onClick={disableTwoFactor} disabled={busy}>
                Uitzetten
              </Button>
            )}
          </>
        ) : setupOpen && secret ? (
          <div className="flex flex-col gap-2">
            {user.isCoach && <p className="text-xs text-accent">Verplicht voor coaches, omdat zij gezondheidsgegevens van atleten zien.</p>}
            <p className="text-xs text-muted">Voeg deze sleutel toe aan je authenticator-app (Google Authenticator, Authy, 1Password, ...):</p>
            <p className="break-all rounded-lg bg-subtle p-2 text-sm font-semibold">{secret}</p>
            {otpauthUrl && (
              <a href={otpauthUrl} className="text-xs font-semibold text-accent">
                Openen in authenticator-app (op je telefoon)
              </a>
            )}
            <InputField label="Code uit de app" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" inputMode="numeric" />
            {twoFactorError && <p className="text-sm text-accent">{twoFactorError}</p>}
            <Button variant="primary" onClick={confirmSetup} disabled={busy || code.length < 6}>
              Bevestigen
            </Button>
          </div>
        ) : (
          <>
            {user.isCoach && <p className="text-xs text-accent">Verplicht voor coaches, omdat zij gezondheidsgegevens van atleten zien.</p>}
            {twoFactorError && <p className="text-sm text-accent">{twoFactorError}</p>}
            <Button variant="primary" onClick={startSetup} disabled={busy}>
              Instellen
            </Button>
          </>
        )}
      </div>
    </>
  )

  if (isDesktop) {
    return (
      <div className="flex h-screen justify-center overflow-y-auto px-7 py-6 text-ink">
        <div className="w-[520px]">
          <div className="flex items-center gap-3">
            <h1 className="flex-1 font-heading text-[28px] font-bold">Inloggen &amp; beveiliging</h1>
            <Button variant="outline" onClick={() => navigate(-1)}>
              Terug
            </Button>
          </div>
          <div className="mt-4">{content}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-6 pb-10 text-ink">
      <TopBar title="Inloggen & beveiliging" subtitle={user.name} onBack={() => navigate(-1)} />
      <div className="mt-2">{content}</div>
    </div>
  )
}
