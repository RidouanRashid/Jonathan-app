import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.21 "Profiel & instellingen" (node 205:2692): laptop/web legt Account/Meldingen &
// weergave/Privacy & hulp als 3 panelen naast elkaar neer, zelfde opzet als de coach-kant
// (8.25). Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Profiel toont account/meldingen/privacy en kan instellingen wijzigen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const athleteEmail = `sanne-webpa-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.goto('/profiel')
  await page.getByRole('heading', { name: 'Profiel & instellingen' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Account' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Meldingen & weergave' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Privacy & hulp' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Sanne de Vries' }).first()).toBeVisible()
  await shot(page, '9.21-profiel-atleet-web')

  const eveningToggle = page.getByText('Nog niet ingevuld').locator('..').locator('..').getByRole('checkbox')
  await expect(eveningToggle).toBeChecked()
  await eveningToggle.click()
  await expect.poll(async () => (await (await page.request.get('/api/athlete/settings')).json()).eveningReminder).toBe(false)
  await expect(eveningToggle).not.toBeChecked()

  await page.getByRole('button', { name: 'donker', exact: true }).click()
  await expect.poll(async () => (await (await page.request.get('/api/auth/me')).json()).user.themePreference).toBe('donker')

  await page.getByRole('button', { name: /Mijn gegevens downloaden/ }).click()
  await page.getByText('Onderweg per e-mail').waitFor()
  await shot(page, '9.21-profiel-atleet-web-export')
})
