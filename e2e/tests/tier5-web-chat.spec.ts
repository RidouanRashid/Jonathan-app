import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.21 "Chat" (node 203:2539): laptop/web legt de chatlijst als paneel links + het
// geselecteerde gesprek rechts neer i.p.v. ernaartoe te navigeren. Forceert het
// laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Chat toont lijst en gesprek, kan een bericht versturen', async ({ page, request: coachRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webc-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webc-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')
  const coachId = (await (await page.request.get('/api/auth/me')).json()).user.id

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  const requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: {} })

  const chatRes = await athleteCtx.get(`/api/chats/with/${coachId}`)
  const { chatId } = await chatRes.json()
  await athleteCtx.post(`/api/chats/${chatId}/messages`, { data: { body: 'Hoe laat verzamelen we morgen?' } })

  await page.goto('/chats')
  await page.getByRole('heading', { name: 'Chat' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Sanne de Vries' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Hoe laat verzamelen we morgen?' }).first()).toBeVisible()
  await shot(page, '8.21-chat-web')

  await page.getByPlaceholder('Typ een bericht…').fill('17:30 op de baan!')
  await page.getByRole('button', { name: 'Versturen' }).click()
  await expect(page.locator(':visible', { hasText: '17:30 op de baan!' }).first()).toBeVisible()
  await shot(page, '8.21-chat-web-verstuurd')

  const messages = await (await athleteCtx.get(`/api/chats/${chatId}/messages`)).json()
  expect(messages.messages.some((m: { body: string }) => m.body === '17:30 op de baan!')).toBe(true)

  await athleteCtx.dispose()
})
