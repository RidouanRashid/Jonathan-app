import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.5 "Eerste keer (coach)" (node 201:1805): laptop/web legt de 3 stappen naast elkaar
// neer i.p.v. mobiel's verticale lijst. Zelfde trigger als mobiel (0 groepen, niet
// weggeklikt). Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Eerste keer toont 3 stappen naast elkaar en kan worden weggeklikt', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webeerstekeer-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.getByRole('heading', { name: 'Welkom, Mark' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Maak een groep' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Nodig je atleten uit' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Plan je eerste training' }).first()).toBeVisible()
  await shot(page, '8.5-eerste-keer-web')

  await page.getByRole('button', { name: 'Groep maken' }).click()
  await page.waitForURL('**/groep/nieuw')
  await page.goto('/overzicht')
  await page.getByRole('heading', { name: 'Welkom, Mark' }).waitFor()

  await page.getByRole('button', { name: 'Ik kijk eerst rond' }).click()
  await page.getByRole('heading', { name: 'Overzicht' }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Overzicht' }).waitFor()
})
