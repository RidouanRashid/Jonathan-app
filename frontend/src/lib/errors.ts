// Vertaalt de foutcodes die de API teruggeeft (zie api/src/Controllers/*) naar de
// letterlijke Nederlandse tekst. De API blijft zo onafhankelijk van Figma-kopij.
const MESSAGES: Record<string, string> = {
  invalid_email: 'Vul een geldig e-mailadres in.',
  weak_password: 'Je wachtwoord moet minstens 8 tekens hebben.',
  name_required: 'Vul je naam in.',
  role_required: 'Kies een rol.',
  email_in_use: 'Dit e-mailadres heeft al een account.',
  invalid_parent_email: 'Vul een geldig e-mailadres van een ouder of verzorger in.',
  invalid_credentials: 'E-mail of wachtwoord klopt niet. Na 5 pogingen wacht je 15 minuten.',
  account_locked: 'Te veel mislukte pogingen. Probeer het over 15 minuten opnieuw.',
  not_authenticated: 'Je bent niet ingelogd.',
  invalid_birth_date: 'Vul een geldige geboortedatum in.',
  invalid_or_expired_token: 'Deze link is verlopen of ongeldig.',
  coach_not_found: 'Coach niet gevonden.',
  link_already_exists: 'Je hebt deze coach al een verzoek gestuurd.',
  invalid_endpoint: 'Meldingen konden niet worden ingesteld.',
  invalid_code: 'Deze code klopt niet of is verlopen.',
  required_for_coaches: 'Tweestapsverificatie is verplicht voor coaches.',
  already_enabled: 'Tweestapsverificatie staat al aan.',
  invalid_or_expired_invite: 'Deze uitnodigingslink is verlopen of ongeldig.',
  already_has_club: 'Je bent al aan een club gekoppeld.',
}

export function errorMessage(code: string): string {
  return MESSAGES[code] ?? 'Er ging iets mis. Probeer het opnieuw.'
}
