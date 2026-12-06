import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.22 "Bericht aan groep" (node 203:2665): laptop/web legt dit neer als eigen,
// gecentreerde pagina op dezelfde /bericht-aan-groep-route (net als mobiel), i.p.v.
// Figma's modaal venster over 8.21 heen. Forceert het laptop-viewport en draait maar in 1
// project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Bericht aan groep kiest groep, snel kiezen en verstuurt', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webgroepbericht-${stamp}@voorbeeld.nl`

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

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: `sanne-webgroepbericht-${stamp}@voorbeeld.nl`, password: 'wachtwoord123', is_athlete: true },
  })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  const requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })

  await page.goto('/chats')
  await page.getByRole('button', { name: 'Bericht aan groep' }).click()
  await page.waitForURL('**/bericht-aan-groep')
  await page.getByRole('heading', { name: 'Bericht aan groep' }).waitFor()
  await expect(page.getByText('Sprintgroep · 1')).toBeVisible()
  await shot(page, '8.22-bericht-aan-groep-web')

  await page.getByText('Training gaat niet door').click()
  await expect(page.locator('input')).toHaveValue('Training gaat niet door')
  await page.getByRole('button', { name: /Versturen naar 1 atleten/ }).click()
  await expect(page.getByText('Verzonden.')).toBeVisible()
  await page.waitForURL('**/chats')

  const athleteMessages = await (await athleteCtx.get('/api/chats')).json()
  const athleteChat = await (await athleteCtx.get(`/api/chats/${athleteMessages.chats[0].chatId}/messages`)).json()
  expect(athleteChat.messages.some((m: { body: string }) => m.body === 'Training gaat niet door')).toBe(true)

  await athleteCtx.dispose()
})
