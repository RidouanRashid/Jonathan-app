import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.6 "Vandaag en week" (node 193:1556): laptop/web combineert /vandaag, /week en de
// "snelle" Afronden-stap (status + RPE) in 1 pagina. Forceert het laptop-viewport
// expliciet en draait maar in 1 project — het mobiel-project zou met hetzelfde geforceerde
// viewport gewoon dezelfde test nog een keer uitvoeren, puur overbodige dubbele belasting
// op dezelfde coach-atleet-test-database.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Vandaag toont week, schema en rondt af in dezelfde pagina', async ({ page, request: athleteRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webv-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webv-${stamp}@voorbeeld.nl`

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
    data: { title: 'Tempo 300m + kracht', date: new Date().toISOString().slice(0, 10), time: '17:30', location: 'Baan', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await page.request.post(`/api/blocks/${blockId}/exercises`, {
    data: { name: '300m', sets: 4, reps: '300m', intensity_type: 'time', intensity_value: '42-43 s', rest: '5:00' },
  })
  await page.request.put(`/api/trainings/${trainingId}`, { data: { expected_effort: 7 } })

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.context().clearCookies()
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  await athleteCtx.post('/api/auth/login', { data: { email: coachEmail, password: 'wachtwoord123' } })
  const requests = await (await athleteCtx.get('/api/links/requests')).json()
  await athleteCtx.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })
  await athleteCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  const chatRes = await athleteCtx.get(`/api/chats/with/${coachId}`)
  const { chatId } = await chatRes.json()
  await athleteCtx.post(`/api/chats/${chatId}/messages`, { data: { body: 'Hoe laat verzamelen we?' } })

  await page.goto('/vandaag')
  await page.getByText('Deze week').waitFor()
  await expect(page.locator(':visible', { hasText: 'Schema' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Na de training' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Voorgesteld: 7, zoals je coach verwachtte' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Hoe laat verzamelen we?' }).first()).toBeVisible()
  await shot(page, '9.6-vandaag-en-week-web')

  await page.getByRole('button', { name: 'Versturen naar coach' }).click()
  await page.getByText('Verstuurd naar je coach.').waitFor()

  const completion = await (await page.request.get(`/api/athlete/trainings/${trainingId}`)).json()
  expect(completion.completion.status).toBe('gedaan')
  expect(completion.completion.perceivedEffort).toBe(7)

  await athleteCtx.dispose()
})
