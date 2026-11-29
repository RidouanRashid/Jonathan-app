import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'

// Figma 1.5 "Snel ontgrendelen" (node 169:1224). Verschijnt alleen na lange tijd niet
// gebruikt of op een nieuw toestel — biometrisch (Face ID/Touch ID/vingerafdruk), met
// wachtwoord als reserve. Er is geen registratiescherm voor een platform-credential in
// Figma gespecificeerd, dus zonder eerder geregistreerde credential valt dit altijd
// terug op de wachtwoordlink (zie CLAUDE.md-afsluiting van sectie 1 voor deze beperking).
export function QuickUnlock() {
  const navigate = useNavigate()
  const name = localStorage.getItem('lastUserName')?.split(' ')[0] ?? ''

  async function tryBiometric() {
    if (!window.PublicKeyCredential) {
      navigate('/inloggen')
      return
    }
    try {
      await navigator.credentials.get({ mediation: 'optional' })
      navigate('/vandaag')
    } catch {
      navigate('/inloggen')
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-bg px-6 pt-20 text-center text-ink">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent font-heading text-xl font-bold text-white">
        CA
      </div>
      <h1 className="mt-6 font-heading text-2xl font-bold">Welkom terug{name ? `, ${name}` : ''}</h1>
      <p className="mt-2 text-sm text-muted">Kijk naar je telefoon om de app te openen.</p>

      <div className="mt-10 flex h-[120px] w-[120px] items-center justify-center rounded-2xl border border-line bg-white text-4xl">
        ⌗
      </div>

      <Button variant="primary" onClick={tryBiometric} className="mt-10 w-full">
        Openen met Face ID
      </Button>
      <button
        type="button"
        onClick={() => navigate('/inloggen')}
        className="mt-4 text-sm font-semibold text-accent"
      >
        Inloggen met wachtwoord
      </button>
    </div>
  )
}
