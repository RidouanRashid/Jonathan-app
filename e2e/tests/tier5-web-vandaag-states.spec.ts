import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.5 "wachten op coach" (node 206:2699), 9.12 "rustdag" (node 206:2996),
// 9.13 "afgelast" (node 204:2696), en "afgemeld" (geen Figma-nummer, zelfde opzet als de
// andere 3): laptop/web legt elke staat als eigen centrale kaart + "Deze week"/"Rest van
// de week"-paneel neer, i.p.v. de mobiele volledig-scherm-kaart. Forceert het
// laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Vandaag toont wachten-op-coach, rustdag en afgelast', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webvs-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webvs-${stamp}@voorbeeld.nl`

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id
  const groupRes = await coachCtx.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  // 9.5 wachten op coach (koppelverzoek nog niet geaccepteerd)
  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  await page.goto('/vandaag')
  await expect(page.getByText(/Wachten op Mark Koster/)).toBeVisible()
  await shot(page, '9.5-vandaag-wachten-op-coach-web')

  const linkId = (await (await coachCtx.get('/api/links/requests')).json()).requests[0].id
  await coachCtx.post(`/api/links/${linkId}/accept`, { data: { group_id: groupId } })

  // 9.12 rustdag (geen training vandaag)
  await page.goto('/vandaag')
  await page.getByText('Rustdag', { exact: true }).waitFor()
  await expect(page.getByText('Deze week', { exact: true })).toBeVisible()
  await shot(page, '9.12-vandaag-rustdag-web')

  const today = new Date().toISOString().slice(0, 10)
  const trainingRes = await coachCtx.post('/api/trainings', { data: { title: 'Tempo 300m + kracht', time: '17:30', date: today, group_id: groupId } })
  const { id: trainingId } = await trainingRes.json()
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await coachCtx.post(`/api/trainings/${trainingId}/cancel`, { data: { reason: 'Baan dicht', message: 'De baan is bevroren. Donderdag pakken we het op.' } })

  // 9.13 afgelast
  // .first(): de "Deze week"-strip toont vandaag óók een "Afgelast"-badge (zelfde dag),
  // dus getByText('Afgelast') alleen matcht 2 elementen (zie tier4-dark-mode.spec.ts).
  await page.goto('/vandaag')
  await page.getByText('Afgelast', { exact: true }).first().waitFor()
  await expect(page.locator(':visible', { hasText: 'Tempo 300m + kracht' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'De baan is bevroren' }).first()).toBeVisible()
  await shot(page, '9.13-vandaag-afgelast-web')

  await coachCtx.dispose()
})

test('atleet: laptop/web Vandaag toont afgemeld en kan dat ongedaan maken', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now() + 1
  const coachEmail = `mark-webvs2-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webvs2-${stamp}@voorbeeld.nl`

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id
  const groupRes = await coachCtx.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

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
  await coachCtx.post(`/api/links/${linkId}/accept`, { data: { group_id: groupId } })

  const today = new Date().toISOString().slice(0, 10)
  const trainingRes = await coachCtx.post('/api/trainings', { data: { title: 'Duurloop', time: '18:00', date: today, group_id: groupId } })
  const { id: trainingId } = await trainingRes.json()
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await page.request.post(`/api/trainings/${trainingId}/signout`, { data: { reason: 'ziek' } })

  await page.goto('/vandaag')
  await expect(page.getByText(/Afgemeld: ziek/)).toBeVisible()
  await shot(page, '9.x-vandaag-afgemeld-web')

  await page.getByRole('button', { name: 'Ongedaan maken' }).click()
  await expect(page.getByText(/Afgemeld: ziek/)).not.toBeVisible()

  await coachCtx.dispose()
})
