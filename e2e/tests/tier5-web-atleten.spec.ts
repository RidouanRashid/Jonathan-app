import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.23 "Atleten & groepen" (node 203:2819): laptop/web legt de lijst (incl. koppelverzoeken)
// als paneel links + profiel-/gegevenspaneel rechts neer. Forceert het laptop-viewport en
// draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Atleten toont lijst, koppelverzoek accepteren en atleetprofiel', async ({ page, request: coachRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-weban-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-weban-${stamp}@voorbeeld.nl`
  const athlete2Email = `bram-weban-${stamp}@voorbeeld.nl`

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
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  let requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })

  const athlete2Ctx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athlete2Ctx.post('/api/auth/register', {
    data: { name: 'Bram Smit', email: athlete2Email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athlete2Ctx.post('/api/links/request', { data: { coach_id: coachId } })

  await page.goto('/atleten')
  await page.getByRole('heading', { name: 'Atleten & groepen' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Koppelverzoeken (1)' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Bram Smit' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Sanne de Vries' }).first()).toBeVisible()
  await shot(page, '8.23-atleten-web')

  await page.getByRole('button', { name: 'Accepteren' }).click()
  await expect(page.locator(':visible', { hasText: 'Koppelverzoeken' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Sanne de Vries' }).click()
  await page.getByText('Laatste trainingen').waitFor()
  await shot(page, '8.23-atleten-web-profiel')

  requests = await (await page.request.get('/api/links/requests')).json()
  expect(requests.requests).toEqual([])
  const athletesList = await (await page.request.get('/api/athletes')).json()
  const total = athletesList.groups.reduce((sum: number, g: { athletes: unknown[] }) => sum + g.athletes.length, 0)
  expect(total).toBe(2)

  await athleteCtx.dispose()
  await athlete2Ctx.dispose()
})
