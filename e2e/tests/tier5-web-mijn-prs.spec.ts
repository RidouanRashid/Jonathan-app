import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.19 "Mijn PR's" (node 205:2450): laptop/web legt Baan/Kracht als panelen naast elkaar
// neer i.p.v. gestapelde secties. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Mijn PR\'s toont Baan en Kracht naast elkaar', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const athleteEmail = `sanne-webprs-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.request.post('/api/prs', { data: { exercise_name: '400m', value: '55,10', category: 'lopen' } })
  await page.request.post('/api/prs', { data: { exercise_name: 'Back squat', value: '100 kg', category: 'kracht', is_estimated: false } })

  await page.goto('/prs')
  await page.getByRole('heading', { name: /Mijn PR/ }).waitFor()
  await expect(page.getByText('Baan', { exact: true })).toBeVisible()
  await expect(page.getByText('Kracht · 1RM')).toBeVisible()
  await expect(page.locator(':visible', { hasText: '55,10' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: '100 kg' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Nieuw' }).first()).toBeVisible()
  await shot(page, '9.19-mijn-prs-web')
})
