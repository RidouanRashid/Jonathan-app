import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.14 "Week & eerdere trainingen" (node 204:2776) en 9.15 "Training terugkijken"
// (node 204:2908): laptop/web legt "Deze week" + "Eerdere weken" naast elkaar (9.14) en
// het schema (per blok) + "Jouw afronding" naast elkaar (9.15) neer. Forceert het
// laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Week toont eerdere weken, Training terugkijken toont schema en afronding', async ({ page, request: athleteRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webw-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webw-${stamp}@voorbeeld.nl`
  const pastDate = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10)

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')
  const coachId = (await (await page.request.get('/api/auth/me')).json()).user.id

  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()
  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m', date: pastDate, time: '17:30', location: 'Baan', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await page.request.post(`/api/blocks/${blockId}/exercises`, {
    data: { name: '300m', sets: 4, reps: '300m', intensity_type: 'time', intensity_value: '42-43 s', rest: '5:00' },
  })
  const fullTraining = await (await page.request.get(`/api/trainings/${trainingId}`)).json()
  const schemaRowId = fullTraining.blocks[0].exercises[0].rows[0].id

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  const requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/completions', {
    data: {
      training_id: trainingId,
      status: 'gedaan',
      perceived_effort: 7,
      results: [{ schema_row_id: schemaRowId, result_value: '42,6 s' }],
    },
  })

  await page.context().clearCookies()
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  // 9.14 Week & eerdere trainingen
  await page.goto('/week')
  await page.getByRole('heading', { name: /Week/ }).waitFor()
  await expect(page.getByText('Eerdere weken', { exact: true })).toBeVisible()
  const historyRow = page.getByRole('button', { name: /Tempo 300m/ })
  await expect(historyRow).toBeVisible()
  await expect(historyRow.getByText('Gedaan')).toBeVisible()
  await shot(page, '9.14-week-en-eerdere-trainingen-web')

  // 9.15 Training terugkijken
  await historyRow.click()
  await page.waitForURL('**/training/*/terugkijken')
  await page.getByRole('heading', { name: 'Tempo 300m' }).waitFor()
  await expect(page.getByText('Schema en resultaat')).toBeVisible()
  await expect(page.getByText('Tempo', { exact: true })).toBeVisible()
  await expect(page.locator(':visible', { hasText: '42,6 s' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Jouw afronding' }).first()).toBeVisible()
  await shot(page, '9.15-training-terugkijken-web')

  await athleteCtx.dispose()
})
