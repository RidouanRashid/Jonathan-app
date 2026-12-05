import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.20 Presentie (node 203:2386): laptop/web legt een tabel met groepchips neer i.p.v.
// mobiel's lijst-met-staafjes. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Presentie toont tabel en filtert op groep', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webpresentie-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webpresentie-${stamp}@voorbeeld.nl`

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
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', is_athlete: true },
  })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  const requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })

  await page.goto(`/presentie`)
  await page.getByRole('heading', { name: 'Presentie' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Alle atleten' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Sprintgroep' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Individueel' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Aanwezig' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Sanne de Vries' }).first()).toBeVisible()
  await shot(page, '8.20-presentie-web')

  await page.getByText('Individueel').click()
  await expect(page.locator(':visible', { hasText: 'Sanne de Vries' })).toHaveCount(0)

  await athleteCtx.dispose()
})
