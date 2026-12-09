import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 1.13 "Inloggen – fout" (node 247:2706) + 1.14 "Account aanmaken – e-mail in gebruik"
// (node 247:2759) + 8.29 (web, zelfde als 1.13, geen apart web-node voor 1.14). Beide
// foutmeldingen bestonden al als API-foutcode (invalid_credentials/email_in_use) maar zonder
// de 1.13-lockout en zonder 1.14's "Inloggen"/"Wachtwoord vergeten"-uitwegen.
test('account aanmaken met al bestaand e-mailadres toont Inloggen/Wachtwoord vergeten', async ({ page }) => {
  const stamp = Date.now()
  const email = `dubbel-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Al Geregistreerd', email, password: 'wachtwoord123', is_athlete: true },
  })

  await page.goto('/welkom')
  await page.getByText('Ik ben atleet').click()
  await page.getByLabel('Volledige naam').fill('Nieuwe Poging')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('eenanderwachtwoord')
  await page.getByText('Ik ga akkoord met de privacyverklaring').click()
  await page.getByRole('button', { name: 'Account aanmaken' }).click()

  await page.getByText('Dit e-mailadres heeft al een account.').waitFor()
  await shot(page, '1.14-account-aanmaken-email-in-gebruik')

  await expect(page.getByRole('button', { name: 'Inloggen' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Wachtwoord vergeten' })).toBeVisible()
  await page.getByRole('button', { name: 'Wachtwoord vergeten' }).click()
  await page.waitForURL('**/wachtwoord-vergeten')
})

test('inloggen met 5x verkeerd wachtwoord blokkeert het account 15 minuten', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobiel', 'zelfde backend-gedrag als desktop, hier niet dubbel getest')
  const stamp = Date.now()
  const email = `geblokkeerd-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Vaak Fout', email, password: 'juistwachtwoord123', is_athlete: true },
  })

  await page.goto('/inloggen')
  for (let i = 0; i < 5; i++) {
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Wachtwoord').fill('foutwachtwoord')
    await page.getByRole('button', { name: 'Inloggen' }).click()
    await page.getByText('E-mail of wachtwoord klopt niet.', { exact: false }).waitFor()
  }
  await shot(page, '1.13-inloggen-fout')

  // Zelfs het JUISTE wachtwoord werkt nu niet meer — het account is geblokkeerd.
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('juistwachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.getByText('Te veel mislukte pogingen.', { exact: false }).waitFor()
  await expect(page).toHaveURL(/\/inloggen/)
})
