import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach stelt verwachte zwaarte in; atleet ziet het als voorstel bij afronden', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
  const coachEmail = `mark-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-${stamp}@voorbeeld.nl`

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
  const trainingRes = await page.request.post('/api/trainings', { data: { title: 'Tempo 300m', date: '2026-12-02', group_id: groupId } })
  const { id: trainingId } = await trainingRes.json()

  await page.goto(`/training/${trainingId}/bewerken`)
  await page.getByText('Verwachte zwaarte (optioneel)').waitFor()
  await shot(page, '2.6-verwachte-zwaarte')
  await page.getByRole('button', { name: '8', exact: true }).click()

  const training = await (await page.request.get(`/api/trainings/${trainingId}`)).json()
  expect(training.expectedEffort).toBe(8)

  // Eerst de atleet aan de groep koppelen, pas daarna publiceren — publiceren wijst alleen
  // de op dat moment aanwezige groepsleden toe.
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

  await page.goto(`/afronden/${trainingId}`)
  await page.getByText('Klaar in 2 tikken').waitFor()
  await expect(page.getByText('Voorgesteld: 8, zoals je coach verwachtte')).toBeVisible()
  await expect(page.getByRole('button', { name: '8', exact: true })).toHaveClass(/bg-accent/)
  await shot(page, '5.1-afronden-voorgesteld-cijfer')

  await athleteCtx.dispose()
})
