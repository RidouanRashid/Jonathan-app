import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach: /profiel en /privacy blijven de coach-schermen tonen', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.goto('/profiel')
  await page.getByText('Atleten vinden je hiermee').waitFor()

  await page.goto('/privacy')
  await page.getByText('Gezondheidsgegevens van atleten').waitFor()
})

test('atleet: profiel, privacy, instellingen, help en account verwijderen', async ({ page }) => {
  const stamp = Date.now()
  const email = `sanne-${stamp}@voorbeeld.nl`
  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.goto('/profiel')
  await page.getByText('Sanne de Vries').first().waitFor()
  await page.getByText('MIJN COACHES').waitFor()
  await shot(page, '5.13-profiel')

  await page.getByRole('button', { name: 'Privacy & account' }).click()
  await page.getByText('TOESTEMMINGEN').waitFor()
  await shot(page, '5.20-privacy-account')
  await page.getByText('Opslaan van mijn klachten').waitFor()
  const toggle = page.locator('input[type=checkbox]').first()
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  await expect(toggle).not.toBeChecked()
  const privacyApi = await (await page.request.get('/api/privacy-settings')).json()
  expect(privacyApi.storeComplaints).toBe(false)

  await page.goto('/instellingen')
  await page.getByText('BEVEILIGING').waitFor()
  await shot(page, '5.22-instellingen')
  await Promise.all([
    page.waitForResponse((res) => res.url().includes('/api/athlete/settings') && res.request().method() === 'PUT'),
    page.getByRole('button', { name: 'donker', exact: true }).click(),
  ])
  const settingsApi = await (await page.request.get('/api/athlete/settings')).json()
  expect(settingsApi.themePreference).toBe('donker')

  await page.goto('/help')
  await page.getByText('VEELGESTELDE VRAGEN').waitFor()
  await shot(page, '5.23-help-contact')

  await page.goto('/account/verwijderen')
  await page.getByText('Account verwijderen?').waitFor()
  await shot(page, '5.21-account-verwijderen')
  const deleteButton = page.getByRole('button', { name: 'Account definitief verwijderen' })
  await expect(deleteButton).toBeDisabled()
  await page.getByPlaceholder('VERWIJDER').fill('verwijder')
  await expect(deleteButton).toBeDisabled()
  await page.getByPlaceholder('VERWIJDER').fill('VERWIJDER')
  await expect(deleteButton).toBeEnabled()
  await deleteButton.click()
  await page.waitForURL('**/welkom')

  const meAfterDelete = await (await page.request.get('/api/auth/me')).json()
  expect(meAfterDelete.user).toBeNull()
})
