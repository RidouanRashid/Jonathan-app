import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.6 "Overzicht" (node 201:1883): laptop/web-zijbalk + 4 statistiek-tegels + 3-koloms
// werkvlak. Forceert het laptop-viewport expliciet en draait maar in 1 project — het
// mobiel-project zou met hetzelfde geforceerde viewport gewoon dezelfde test nog een keer
// uitvoeren, puur overbodige dubbele belasting op dezelfde coach-atleet-test-database.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Overzicht toont zijbalk, statistiek-tegels en 3-koloms werkvlak', async ({ page, request: coachRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-web-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-web-${stamp}@voorbeeld.nl`
  const athlete2Email = `milan-web-${stamp}@voorbeeld.nl`
  const athlete3Email = `bram-web-${stamp}@voorbeeld.nl`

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
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Milan Jansen', email: athlete2Email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Bram Smit', email: athlete3Email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  await athleteCtx.post('/api/auth/login', { data: { email: athlete2Email, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  await athleteCtx.post('/api/auth/login', { data: { email: athlete3Email, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })

  const requests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${requests.requests[0].id}/accept`, { data: { group_id: groupId } })
  await page.request.post(`/api/links/${requests.requests[1].id}/accept`, { data: { group_id: groupId } })
  // Bram Smit's koppelverzoek blijft bewust openstaan voor "Actie nodig".

  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m + kracht', date: new Date().toISOString().slice(0, 10), time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/completions', { data: { training_id: trainingId, status: 'gedaan', perceived_effort: 8 } })
  await athleteCtx.post('/api/complaints', {
    data: { context: 'na_afloop', training_id: trainingId, body_location: 'Enkel', side: 'links', pain_level: 6, kind: 'plotseling' },
  })

  await page.goto('/overzicht')
  await page.getByText('Ingevuld vandaag').waitFor()
  await expect(page.locator(':visible', { hasText: '1 van 2' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Actie nodig' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: '1 koppelverzoeken' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Vandaag gepland' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Recent gedaan' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Sanne de Vries' }).first()).toBeVisible()
  await shot(page, '8.6-overzicht-web')

  await athleteCtx.dispose()
})
