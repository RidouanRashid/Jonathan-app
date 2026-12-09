import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 5.25/9.26 "Coach loskoppelen": atleet ontkoppelt een gekoppelde coach vanuit Profiel.
// Na loskoppelen moet de coach weg zijn uit de lijst en de 1-op-1 chat gesloten (geen
// chat_participants meer) — zie LinksControllerTest::testUnlinkRemovesAcceptedLinkAndClosesChat
// voor de backend-kant.
test('atleet: coach loskoppelen vanuit Profiel (mobiel)', async ({ page }) => {
  const stamp = Date.now()
  const coachEmail = `mark-ul-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-ul-${stamp}@voorbeeld.nl`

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

  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  const linkId = (await (await coachCtx.get('/api/links/requests')).json()).requests[0].id
  await coachCtx.post(`/api/links/${linkId}/accept`, {})
  await page.request.get(`/api/chats/with/${coachId}`)

  await page.goto('/profiel')
  await page.getByText('Mark Koster').click()
  await page.getByText('Na loskoppelen ziet Mark niets meer van je').waitFor()
  await shot(page, '5.25-coach-loskoppelen')

  await Promise.all([
    page.waitForResponse((res) => res.url().includes('/api/links/coach/') && res.request().method() === 'DELETE'),
    page.getByRole('button', { name: 'Loskoppelen' }).click(),
  ])

  await expect(page.getByText('Mark Koster')).toHaveCount(0)

  const profileApi = await (await page.request.get('/api/athlete/profile')).json()
  expect(profileApi.coaches).toHaveLength(0)

  const chatsAfter = await (await coachCtx.get('/api/chats')).json()
  expect(chatsAfter.chats.find((c: { otherUserId: number }) => c.otherUserId !== coachId)).toBeUndefined()
})

test('atleet: coach loskoppelen vanuit Profiel & instellingen (web)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-ulw-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-ulw-${stamp}@voorbeeld.nl`

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Esther Visser', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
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

  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  const linkId = (await (await coachCtx.get('/api/links/requests')).json()).requests[0].id
  await coachCtx.post(`/api/links/${linkId}/accept`, {})

  await page.goto('/profiel')
  await page.getByText('Profiel & instellingen').waitFor()
  await page.getByText('Esther Visser').click()
  await page.getByText('Na loskoppelen ziet Esther niets meer van je').waitFor()
  await shot(page, '9.26-coach-loskoppelen')

  await Promise.all([
    page.waitForResponse((res) => res.url().includes('/api/links/coach/') && res.request().method() === 'DELETE'),
    page.getByRole('button', { name: 'Loskoppelen' }).click(),
  ])

  const profileApi = await (await page.request.get('/api/athlete/profile')).json()
  expect(profileApi.coaches).toHaveLength(0)
})
