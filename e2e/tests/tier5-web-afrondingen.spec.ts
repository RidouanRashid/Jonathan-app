import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.18 "Afrondingen" (node 203:2089): laptop/web legt de lijst als paneel links + een
// detailpaneel rechts neer i.p.v. ernaartoe te navigeren. Forceert het laptop-viewport en
// draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Afrondingen toont lijst en detailpaneel, duim omhoog stuurt chatbericht', async ({ page, request: coachRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-weba-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-weba-${stamp}@voorbeeld.nl`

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
    data: { title: 'Tempo 300m + kracht', date: '2026-12-01', time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await page.request.post(`/api/blocks/${blockId}/exercises`, {
    data: { name: '300m', sets: 4, reps: '300m', intensity_type: 'time', intensity_value: '42-43 s', rest: '5:00' },
  })

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  const athleteId = (await (await athleteCtx.get('/api/auth/me')).json()).user.id
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  const requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/completions', { data: { training_id: trainingId, status: 'gedaan', perceived_effort: 8 } })

  await page.goto('/afrondingen')
  await page.getByRole('heading', { name: 'Afrondingen' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Sanne de Vries' }).first()).toBeVisible()
  await shot(page, '8.18-afrondingen-web')

  await page.getByRole('button', { name: '👍 Duim omhoog' }).waitFor()
  await shot(page, '8.18-afrondingen-web-detail')

  await page.getByRole('button', { name: '👍 Duim omhoog' }).click()
  await page.getByText('Verstuurd ✓').waitFor()

  const chat = await (await page.request.get(`/api/chats/with/${athleteId}`)).json()
  const messages = await (await page.request.get(`/api/chats/${chat.chatId}/messages`)).json()
  expect(messages.messages.some((m: { body: string }) => m.body === '👍 Goed gedaan')).toBe(true)

  await athleteCtx.dispose()
})
