import { useAuth } from '../lib/AuthContext'
import { Privacy } from './coach/Privacy'
import { AthletePrivacy } from './athlete/AthletePrivacy'

// /privacy is één gedeelde route voor beide rollen (coach 3.14 / atleet 5.20).
export function PrivacyRouter() {
  const { user } = useAuth()
  if (!user) return null
  return user.activeRole === 'coach' ? <Privacy /> : <AthletePrivacy />
}
