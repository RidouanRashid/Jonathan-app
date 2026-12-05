import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.19 Klachtmelding (node 203:2259): laptop/web legt Melding, "Eerder bij [naam]" (historie)
// en Opvolgen naast elkaar neer. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Klachtmelding toont melding, historie en opvolgen naast elkaar', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webklacht-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webklacht-${stamp}@voorbeeld.nl`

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
  const requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })

  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m', date: new Date().toISOString().slice(0, 10), time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  // Oudere, nog niet bekeken klacht ("Eerder bij Sanne" moet deze tonen als "Open").
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/complaints', {
    data: { context: 'vooraf', body_location: 'Hamstring', side: 'rechts', pain_level: 3, kind: 'stijfheid' },
  })

  // Nieuwe, ernstige klacht na deze training.
  const complaintRes = await athleteCtx.post('/api/complaints', {
    data: { context: 'na_afloop', training_id: trainingId, body_location: 'Enkel', side: 'links', pain_level: 6, kind: 'plotseling' },
  })
  const { id: complaintId } = await complaintRes.json()

  await page.goto(`/klacht/${complaintId}`)
  await page.getByRole('heading', { name: 'Klachtmelding' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'Enkel links' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'fysio of huisarts' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Eerder bij Sanne' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Hamstring' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Open' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Besproken op' }).first()).toBeVisible()
  await shot(page, '8.19-klachtmelding-web')

  await page.getByRole('button', { name: 'Training aanpassen' }).click()
  await page.waitForURL('**/planning')

  await athleteCtx.dispose()
})
