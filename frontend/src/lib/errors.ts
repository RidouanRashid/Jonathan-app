// Vertaalt de foutcodes die de API teruggeeft (zie api/src/Controllers/*) naar de
// letterlijke Nederlandse tekst. De API blijft zo onafhankelijk van Figma-kopij.
const MESSAGES: Record<string, string> = {
  invalid_email: 'Vul een geldig e-mailadres in.',
  weak_password: 'Je wachtwoord moet minstens 8 tekens hebben.',
  name_required: 'Vul je naam in.',
  role_required: 'Kies een rol.',
  email_in_use: 'Dit e-mailadres is al in gebruik.',
  invalid_parent_email: 'Vul een geldig e-mailadres van een ouder of verzorger in.',
  invalid_credentials: 'E-mailadres of wachtwoord onjuist.',
  not_authenticated: 'Je bent niet ingelogd.',
  invalid_birth_date: 'Vul een geldige geboortedatum in.',
  invalid_or_expired_token: 'Deze link is verlopen of ongeldig.',
  coach_not_found: 'Coach niet gevonden.',
  link_already_exists: 'Je hebt deze coach al een verzoek gestuurd.',
  invalid_endpoint: 'Meldingen konden niet worden ingesteld.',
}

export function errorMessage(code: string): string {
  return MESSAGES[code] ?? 'Er ging iets mis. Probeer het opnieuw.'
}
