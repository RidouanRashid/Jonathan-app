import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.24 "Groep beheren & uitnodigen" (node 203:3015): laptop/web legt "Groep beheren" (3.10)
// en "Atleten uitnodigen" (3.12) naast elkaar neer op 1 pagina i.p.v. 2 losse mobiele
// routes; /groep/:id/uitnodigen redirect't hiernaartoe op desktop. Forceert het
// laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Groep beheren toont leden en uitnodigen naast elkaar', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webgroep-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  // Redirect-check: /uitnodigen moet op desktop naar /beheren doorzetten.
  await page.goto(`/groep/${groupId}/uitnodigen`)
  await page.waitForURL(`**/groep/${groupId}/beheren`)
  await page.getByRole('heading', { name: 'Sprintgroep' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Uitnodigen' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Leden (0)' }).first()).toBeVisible()
  await shot(page, '8.24-groep-beheren-web')

  await page.getByLabel('Naam van de groep').fill('Sprintgroep A')
  await page.getByRole('button', { name: 'Opslaan' }).click()
  await expect.poll(async () => (await (await page.request.get(`/api/groups/${groupId}`)).json()).name).toBe('Sprintgroep A')

  await page.goto('/groep/nieuw')
  await page.getByRole('heading', { name: 'Nieuwe groep' }).waitFor()
  await page.getByLabel('Naam van de groep').fill('Hordengroep')
  await page.getByRole('button', { name: 'Groep aanmaken' }).click()
  await page.waitForURL(/\/groep\/\d+\/beheren/)
  await page.getByRole('heading', { name: 'Hordengroep' }).waitFor()
})
