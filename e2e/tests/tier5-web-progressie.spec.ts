import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.18 "Progressie" (node 193:1751): laptop/web legt een gemengde PR-tegelrij bovenaan,
// "Eerdere trainingen" links en "Rekenhulp kracht" rechts neer i.p.v. de mobiele
// Lopen/Kracht-tabs. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Progressie toont PR-tegels, eerdere trainingen en rekenhulp', async ({ page, request: athleteRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const athleteEmail = `sanne-webp-${stamp}@voorbeeld.nl`
  const coachEmail = `mark-webp-${stamp}@voorbeeld.nl`
  const pastDate = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')
  const athleteId = (await (await page.request.get('/api/auth/me')).json()).user.id

  await page.request.post('/api/prs', { data: { exercise_name: '400m', value: '55,40', category: 'lopen' } })
  await page.request.post('/api/prs', { data: { exercise_name: 'Back squat', value: '100 kg', category: 'kracht', is_estimated: false } })

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id
  const groupRes = await coachCtx.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()
  const trainingRes = await coachCtx.post('/api/trainings', { data: { title: 'Tempo 4x300m', date: pastDate, group_id: groupId } })
  const { id: trainingId } = await trainingRes.json()

  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  const linkRequests = await (await coachCtx.get('/api/links/requests')).json()
  await coachCtx.post(`/api/links/${linkRequests.requests[0].id}/accept`, { data: { group_id: groupId } })
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await page.request.post('/api/completions', { data: { training_id: trainingId, status: 'gedaan', perceived_effort: 8 } })

  const chatRes = await coachCtx.get(`/api/chats/with/${athleteId}`)
  const { chatId } = await chatRes.json()
  await coachCtx.post(`/api/chats/${chatId}/messages`, { data: { body: 'Goed gedaan!', training_id: trainingId } })

  await page.goto('/progressie')
  await page.getByRole('heading', { name: 'Progressie' }).waitFor()
  await expect(page.locator(':visible', { hasText: '55,40' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: '100 kg' }).first()).toBeVisible()
  await expect(page.getByText('Eerdere trainingen', { exact: true })).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Tempo 4x300m' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: '1 berichten' }).first()).toBeVisible()
  await expect(page.getByText('Rekenhulp kracht')).toBeVisible()
  await expect(page.locator(':visible', { hasText: '85 kg' }).first()).toBeVisible()
  await shot(page, '9.18-progressie-web')

  await coachCtx.dispose()
})
