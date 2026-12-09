import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.1 Inloggen (`201:1695`), 8.2 Account aanmaken (`201:1746`), 8.3 Wachtwoord vergeten
// (`203:2025`), 8.4 Check je mail (`206:2389`), 9.1 Leeftijd en ouder (`206:2622`),
// 9.2 Toestemming klachtgegevens (`206:2642`), 9.3 Coach zoeken (`204:2145`, incl. het
// "Coach toevoegen"-paneel, 9.22 node `206:3469`), 9.4 Meldingen toestaan (`206:2674`):
// gedeeld donker merkpaneel (8.x) of gecentreerde kaart (9.x). Forceert het laptop-viewport
// en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('laptop/web: inloggen, account aanmaken, wachtwoord vergeten en check je mail', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const athleteEmail = `test-webauth-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Test Atleet', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })

  // 8.1 Inloggen
  await page.goto('/inloggen')
  await page.getByText('Welkom terug').waitFor()
  await expect(page.getByText('Coach Atleet').first()).toBeVisible()
  await shot(page, '8.1-inloggen-web')

  // 8.2 Account aanmaken (rol-segment zit op het formulier zelf, geen /welkom-stap op web)
  await page.getByRole('button', { name: 'Account aanmaken' }).click()
  await page.getByRole('heading', { name: 'Account aanmaken' }).waitFor()
  await shot(page, '8.2-account-aanmaken-web')

  // 8.3 Wachtwoord vergeten
  await page.goto('/inloggen')
  await page.getByRole('button', { name: /Wachtwoord vergeten/ }).click()
  await page.getByText('Wachtwoord vergeten', { exact: true }).waitFor()
  await shot(page, '8.3-wachtwoord-vergeten-web')

  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByRole('button', { name: 'Link versturen' }).click()

  // 8.4 Check je mail
  await page.waitForURL('**/wachtwoord-vergeten/verzonden')
  await page.getByText('Check je mail').waitFor()
  await expect(page.locator(':visible', { hasText: athleteEmail }).first()).toBeVisible()
  await shot(page, '8.4-check-je-mail-web')
})

test('laptop/web: volledige atleet-onboarding tot coach zoeken, minderjarige flow', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const athleteEmail = `test-webonb-${stamp}@voorbeeld.nl`
  const coachEmail = `mark-webonb-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })

  await page.goto('/registreren')
  await page.getByRole('button', { name: 'Ik ben atleet' }).click()
  await page.getByLabel('Volledige naam').fill('Test Atleet')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByText('Ik ga akkoord met de privacyverklaring').click()
  await page.getByRole('button', { name: 'Account aanmaken' }).click()

  // 9.1 Leeftijd en ouder (minderjarig)
  await page.waitForURL('**/onboarding/leeftijd')
  await page.getByText('Hoe oud ben je?').waitFor()
  await page.getByLabel('Geboortedatum').fill('2012-03-14')
  await shot(page, '9.1-leeftijd-en-ouder-web')
  await page.getByLabel('E-mail van je ouder').fill('ouder@voorbeeld.nl')
  await page.getByRole('button', { name: 'Volgende' }).click()

  // 1.11 "Toestemming – onder 16" vervangt 9.2 voor minderjarigen (zie
  // sectie1-onder-16.spec.ts voor de uitgebreide dekking van dit scherm).
  await page.waitForURL('**/onboarding/toestemming-onder-16')
  await page.getByText('Je ouder beslist').waitFor()
  await shot(page, '1.11-toestemming-onder-16-web')
  await page.getByRole('button', { name: 'Verder' }).click()

  // 9.4 Meldingen toestaan
  await page.waitForURL('**/onboarding/meldingen')
  await page.getByText('Zet meldingen aan').waitFor()
  await shot(page, '9.4-meldingen-toestaan-web')
  await page.getByRole('button', { name: 'Niet nu' }).click()

  // 9.3 Coach zoeken — Code of link
  await page.waitForURL('**/coach-zoeken')
  await page.getByText('Koppel met je coach').waitFor()
  await shot(page, '9.3-coach-zoeken-web')

  await page.getByRole('button', { name: 'Zoek op naam' }).click()
  await page.getByPlaceholder('Zoek op naam of club').fill('Mark Koster')
  await expect(page.locator(':visible', { hasText: 'Mark Koster' }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Koppelverzoek sturen' }).first().click()
  await expect(page.getByText('Wacht op acceptatie').first()).toBeVisible()
  await shot(page, '9.3-coach-zoeken-web-verzonden')

  // 9.22 Coach toevoegen (het "niet gevonden"-paneel op dezelfde kaart)
  await page.getByRole('button', { name: /Coach niet gevonden/ }).click()
  await page.getByText('Staat je coach er niet in?').waitFor()
  await expect(page.locator(':visible', { hasText: 'coachatleet.app' }).first()).toBeVisible()
  await shot(page, '9.22-coach-toevoegen-web')
})
