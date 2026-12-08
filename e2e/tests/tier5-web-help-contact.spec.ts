import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.23 "Help & contact" (node 205:2836) — gedeeld tussen coach en atleet. Forceert het
// laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Help & contact toont de coach-zijbalk', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webhelp-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.goto('/help')
  await page.getByRole('heading', { name: 'Help & contact' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Veelgestelde vragen' }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Planning' })).toBeVisible()
  await shot(page, '9.23-help-contact-coach-web')

  await page.getByLabel('Onderwerp').fill('Vraag over presentie')
  await page.getByLabel('Bericht').fill('Hoe werkt de presentieformule?')
})

test('atleet: laptop/web Help & contact toont de atleet-zijbalk', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const athleteEmail = `sanne-webhelp-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.goto('/help')
  await page.getByRole('heading', { name: 'Help & contact' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Veelgestelde vragen' }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Progressie' })).toBeVisible()
  await shot(page, '9.23-help-contact-atleet-web')
})
