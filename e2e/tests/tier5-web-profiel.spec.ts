import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.25 "Profiel & instellingen" (node 203:3311): laptop/web legt Account/Meldingen/Privacy
// als 3 panelen naast elkaar neer. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Profiel toont account/meldingen/privacy en kan de club wijzigen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webpr-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.goto('/profiel')
  await page.getByRole('heading', { name: 'Profiel & instellingen' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Account' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Meldingen' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Privacy & hulp' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: coachEmail }).first()).toBeVisible()
  await shot(page, '8.25-profiel-web')

  const clubField = page.getByLabel('Club')
  await expect(clubField).toHaveValue('AV Sprint')
  await clubField.fill('Nieuwe Club')
  await clubField.blur()
  await expect.poll(async () => (await (await page.request.get('/api/coach/profile')).json()).clubName).toBe('Nieuwe Club')

  await page.getByRole('button', { name: /Mijn gegevens downloaden/ }).click()
  await page.getByText('Onderweg per e-mail').waitFor()
  await shot(page, '8.25-profiel-web-export')
})
