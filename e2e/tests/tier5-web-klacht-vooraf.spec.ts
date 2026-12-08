import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.11 "Klacht vooraf" (node 206:3074): laptop/web legt dit neer als dialoog over 9.6 heen
// i.p.v. apart op /klacht/vooraf, net als 9.8/9.10. Forceert het laptop-viewport en draait
// maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Klacht vooraf stuurt een klacht zonder af te melden', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webklachtv-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webklachtv-${stamp}@voorbeeld.nl`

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
    data: { title: 'Tempo 300m', date: new Date().toISOString().slice(0, 10), time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()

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

  await page.goto('/vandaag')
  await page.getByText('Deze week').waitFor()

  await page.getByText('Klacht melden zonder af te melden').click()
  await page.getByRole('heading', { name: 'Klacht melden' }).waitFor()
  await shot(page, '9.11-klacht-vooraf-web')

  const dialog = page.getByRole('dialog')
  await dialog.locator('.cursor-pointer').first().click({ position: { x: 20, y: 190 } })
  await dialog.locator('button', { hasText: /^(Kuit|Scheen|Enkel|Voet)/ }).first().click()
  await dialog.getByRole('button', { name: '6', exact: true }).click()
  await dialog.getByText('Stijfheid', { exact: true }).click()
  await dialog.getByRole('button', { name: 'Versturen' }).click()
  await expect(page.getByRole('heading', { name: 'Klacht melden' })).toHaveCount(0)

  const latest = await (await page.request.get('/api/complaints/latest')).json()
  expect(latest.complaint.kind).toBe('stijfheid')
  expect(latest.complaint.painLevel).toBe(6)

  await athleteCtx.dispose()
})
