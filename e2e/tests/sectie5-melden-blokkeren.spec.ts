import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 5.27/9.28 "Melden of blokkeren": bereikbaar via "⋯" (mobiel) of de knop "Melden of
// blokkeren" (web) in elke 1-op-1 chat. Zie ChatControllerTest voor de backend-kant
// (chat_reports/blocked_users).
test('atleet: gesprek melden en coach blokkeren (mobiel)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobiel', 'desktop-variant heeft een eigen test hieronder')
  const stamp = Date.now()
  const coachEmail = `mark-mb-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-mb-${stamp}@voorbeeld.nl`

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await coachCtx.post('/api/auth/login', { data: { email: coachEmail, password: 'wachtwoord123' } })
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  // chats/with vereist sinds de security-fix (ChatController::withUser()) een geaccepteerde
  // koppeling — anders was dit een ongevraagd gesprek met een willekeurige coach.
  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  const linkRequests = await (await coachCtx.get('/api/links/requests')).json()
  await coachCtx.post(`/api/links/${linkRequests.requests[0].id}/accept`, {})

  const chatRes = await page.request.get(`/api/chats/with/${coachId}`)
  const { chatId } = await chatRes.json()
  await page.goto(`/chat/${chatId}`)
  await page.getByText('Mark Koster').waitFor()

  await page.getByRole('button', { name: 'Meer opties' }).click()
  await page.getByText('Gaat naar de vertrouwenspersoon van AV Sprint').waitFor()
  await shot(page, '5.27-melden-of-blokkeren')

  await Promise.all([
    page.waitForResponse((res) => res.url().includes(`/api/chats/${chatId}/report`)),
    page.getByText('Gesprek melden', { exact: true }).click(),
  ])
  await page.getByText('Melding verstuurd').waitFor()
  await page.getByRole('button', { name: 'Sluiten' }).click()

  const reportRow = await (await coachCtx.get('/api/auth/me')).json()
  expect(reportRow.user.id).toBe(coachId)

  await page.getByRole('button', { name: 'Meer opties' }).click()
  await Promise.all([
    page.waitForResponse((res) => res.url().includes(`/api/chats/${chatId}/block`)),
    page.getByText('Blokkeren', { exact: true }).click(),
  ])
  await page.getByText('Je kunt geen berichten meer sturen in deze chat.').waitFor()

  const messagesAfter = await (await page.request.get(`/api/chats/${chatId}/messages`)).json()
  expect(messagesAfter.blocked).toBe(true)

  const sendAttempt = await page.request.post(`/api/chats/${chatId}/messages`, { data: { body: 'test' } })
  expect(sendAttempt.status()).toBe(403)
})

test('coach: gesprek melden en atleet blokkeren (web)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-mbw-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-mbw-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  const athleteId = (await (await athleteCtx.get('/api/auth/me')).json()).user.id

  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')
  const coachId = (await (await page.request.get('/api/auth/me')).json()).user.id

  // chats/with vereist sinds de security-fix (ChatController::withUser()) een geaccepteerde
  // koppeling — anders was dit een ongevraagd gesprek met een willekeurige atleet.
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  const linkRequests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${linkRequests.requests[0].id}/accept`, {})

  const chatRes = await page.request.get(`/api/chats/with/${athleteId}`)
  const { chatId } = await chatRes.json()
  await page.goto('/chats')
  await page.getByText('Sanne de Vries').first().waitFor()
  await shot(page, '9.28-melden-of-blokkeren')

  await page.getByRole('button', { name: 'Melden of blokkeren' }).click()
  await page.getByText('Gaat naar de vertrouwenspersoon van AV Sprint').waitFor()

  await Promise.all([
    page.waitForResponse((res) => res.url().includes(`/api/chats/${chatId}/block`)),
    page.getByText('Blokkeren', { exact: true }).click(),
  ])
  await page.getByText('Je kunt geen berichten meer sturen in deze chat.').waitFor()

  const sendAttempt = await page.request.post(`/api/chats/${chatId}/messages`, { data: { body: 'test' } })
  expect(sendAttempt.status()).toBe(403)
})
