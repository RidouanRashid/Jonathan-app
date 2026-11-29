import { test, type Page } from '@playwright/test'

// Zelfcontrole voor fase 1, sectie 1 (zie werkwijze in de opdracht): loop de echte flow
// door tegen `coach-atleet-test` en maak screenshots om te vergelijken met
// docs/figma-screenshots/*.png (Figma-referentie, opgehaald via get_screenshot).
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('atleet: volledige onboarding tot coach zoeken', async ({ page }) => {
  await page.goto('/welkom')
  await shot(page, '1.1-welkom')

  await page.getByText('Ik ben atleet').click()
  await shot(page, '1.2-account-aanmaken')

  const email = `test-atleet-${Date.now()}@voorbeeld.nl`
  await page.getByLabel('Volledige naam').fill('Test Atleet')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByText('Ik ga akkoord met de privacyverklaring').click()
  await page.getByRole('button', { name: 'Account aanmaken' }).click()

  await page.waitForURL('**/onboarding/leeftijd')
  await shot(page, '1.6-leeftijd-en-ouder')

  await page.getByLabel('Geboortedatum').fill('2012-03-14')
  await shot(page, '1.6-leeftijd-en-ouder-minderjarig')
  await page.getByLabel('E-mail van je ouder of verzorger').fill('ouder@voorbeeld.nl')
  await page.getByRole('button', { name: 'Volgende' }).click()

  await page.waitForURL('**/onboarding/toestemming-klachten')
  await shot(page, '1.7-toestemming-klachtgegevens')
  await page.getByRole('button', { name: 'Akkoord' }).click()

  await page.waitForURL('**/onboarding/meldingen')
  await shot(page, '1.8-meldingen-toestaan')
  await page.getByText('Nu niet').click()

  await page.waitForURL('**/coach-zoeken')
  await shot(page, '4.1-coach-zoeken')

  await page.getByText('Nodig uit via link').click()
  await page.getByText(/coachatleet\.app\/c\//).waitFor()
  await shot(page, '4.15-coach-uitnodigen')
})

test('coach: account aanmaken', async ({ page }) => {
  await page.goto('/welkom')
  await page.getByText('Ik ben coach').click()
  await shot(page, '1.3-account-aanmaken-coach')
})

test('inloggen en wachtwoord vergeten', async ({ page }) => {
  await page.goto('/inloggen')
  await shot(page, '1.4-inloggen')

  await page.getByText('Wachtwoord vergeten?').click()
  await shot(page, '1.9-wachtwoord-vergeten')

  await page.getByLabel('E-mail').fill('sanne@voorbeeld.nl')
  await page.getByRole('button', { name: 'Link versturen' }).click()
  await shot(page, '1.10-check-je-mail')
})

test('snel ontgrendelen', async ({ page }) => {
  await page.goto('/ontgrendelen')
  await shot(page, '1.5-snel-ontgrendelen')
})
