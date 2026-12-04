import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.16 "Chat" (node 205:2352): laptop/web legt de chatlijst als paneel links + het
// geselecteerde gesprek rechts neer — atleet-kant mirror van de coach-test
// (tier5-web-chat.spec.ts). Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Chat toont lijst en gesprek, kan een bericht versturen', async ({ page, request: athleteRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webca-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webca-${stamp}@voorbeeld.nl`

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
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
  const requests = await (await coachCtx.get('/api/links/requests')).json()
  await coachCtx.post(`/api/links/${requests.requests[0].id}/accept`, { data: {} })

  const chatRes = await coachCtx.get(`/api/chats/with/${(await (await page.request.get('/api/auth/me')).json()).user.id}`)
  const { chatId } = await chatRes.json()
  await coachCtx.post(`/api/chats/${chatId}/messages`, { data: { body: 'Hoe laat verzamelen we morgen?' } })

  await page.goto('/chat')
  await page.getByRole('heading', { name: 'Chat' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Mark Koster' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Hoe laat verzamelen we morgen?' }).first()).toBeVisible()
  await shot(page, '9.16-chat-web')

  await page.getByPlaceholder('Typ een bericht…').fill('17:30 op de baan!')
  await page.getByRole('button', { name: 'Versturen' }).click()
  await expect(page.locator(':visible', { hasText: '17:30 op de baan!' }).first()).toBeVisible()
  await shot(page, '9.16-chat-web-verstuurd')

  const messages = await (await coachCtx.get(`/api/chats/${chatId}/messages`)).json()
  expect(messages.messages.some((m: { body: string }) => m.body === '17:30 op de baan!')).toBe(true)

  await coachCtx.dispose()
})
