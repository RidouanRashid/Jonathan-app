import { useAuth } from '../lib/AuthContext'
import { CoachProfile } from './coach/CoachProfile'
import { AthleteProfile } from './athlete/AthleteProfile'

// /profiel is één gedeelde route voor beide rollen (coach 3.11 / atleet 5.13) — welk
// scherm getoond wordt hangt af van user.activeRole, niet van een aparte route per rol.
export function ProfileRouter() {
  const { user } = useAuth()
  if (!user) return null
  return user.activeRole === 'coach' ? <CoachProfile /> : <AthleteProfile />
}
