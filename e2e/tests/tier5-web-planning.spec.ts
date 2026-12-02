import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.8 "Planning - week" (node 189:1503): laptop/web legt de week als 7-koloms raster neer
// met een detailpaneel rechts voor de geselecteerde dag, i.p.v. de mobiele verticale lijst
// die ernaartoe navigeert. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Planning toont weekraster en detailpaneel bij selectie', async ({ page, request: coachRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webp-${stamp}@voorbeeld.nl`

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
  const today = new Date().toISOString().slice(0, 10)
  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m + kracht', date: today, time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await page.request.post(`/api/blocks/${blockId}/exercises`, {
    data: { name: '300m', sets: 4, reps: '300m', intensity_type: 'time', intensity_value: '42-43 s', rest: '5:00' },
  })
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto('/planning')
  await page.getByRole('heading', { name: 'Planning' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Tempo 300m + kracht' }).first()).toBeVisible()
  await shot(page, '8.8-planning-week-web')

  await page.getByRole('button', { name: /Tempo 300m \+ kracht/ }).click()
  await expect(page.locator(':visible', { hasText: '42-43 s' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Toewijzen' })).toBeVisible()
  await shot(page, '8.8-planning-week-web-detail')
})
