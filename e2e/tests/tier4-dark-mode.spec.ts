import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 4.16 "Vandaag - donkere modus" (node 186:1487) + 5.22 "Instellingen" (Weergave: Licht/Donker/Systeem).
test('atleet zet donkere modus aan en Vandaag past zich aan', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
  // Lokale datum, geen toISOString() (zie lib/isoWeek.ts).
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const coachEmail = `mark-dark-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-dark-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()
  const coachId = (await (await page.request.get('/api/auth/me')).json()).user.id
  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m + kracht', date: today, time: '17:30', location: 'Baan', group_id: groupId },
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

  // Licht is de standaard: geen `dark`-class op <html>.
  // .first(): op desktop staat de training ook in de "Deze week"-strip (zichtbaar zodra de
  // training op vandaag valt), dus getByText('...') alleen matcht daar 2 elementen. De
  // titelkaart staat in de DOM-volgorde altijd vóór die strip, op beide viewports (mobiel
  // rendert de titel als <p>, niet als heading, dus getByRole('heading', ...) werkt daar niet).
  await page.goto('/vandaag')
  await page.getByText('Tempo 300m + kracht').first().waitFor()
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(false)

  await page.goto('/instellingen')
  await page.getByText('WEERGAVE').waitFor()
  await shot(page, '5.22-instellingen-weergave-licht')

  await Promise.all([
    page.waitForResponse((res) => res.url().includes('/api/auth/me')),
    page.getByRole('button', { name: 'donker', exact: true }).click(),
  ])
  await expect
    .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
    .toBe(true)

  const settingsApi = await (await page.request.get('/api/athlete/settings')).json()
  expect(settingsApi.themePreference).toBe('donker')

  // De voorkeur moet ook na een volledige page-reload direct (geen flits-van-licht) toegepast worden.
  await page.goto('/vandaag')
  await page.getByText('Tempo 300m + kracht').first().waitFor()
  expect(await page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true)
  await shot(page, '4.16-vandaag-donkere-modus')

  await athleteCtx.dispose()
})
