import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 4.13 "zonder internet" + 5.17 "Opgeslagen op je telefoon": een afronding zonder netwerk
// wordt lokaal bewaard (lib/offlineQueue.ts) en automatisch verstuurd zodra de browser weer
// online is (window 'online'-event, zie AuthContext.tsx).
test('atleet rondt af zonder internet; wordt automatisch verstuurd zodra online', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
  const coachEmail = `mark-offline-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-offline-${stamp}@voorbeeld.nl`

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
  const trainingRes = await page.request.post('/api/trainings', { data: { title: 'Tempo 300m', date: '2026-12-01', group_id: groupId } })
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

  await page.goto(`/afronden/${trainingId}`)
  await page.getByText('Klaar in 2 tikken').waitFor()

  await page.context().setOffline(true)
  await page.getByRole('button', { name: '7', exact: true }).click()
  await page.getByRole('button', { name: 'Versturen naar coach' }).click()

  await page.getByText('Opgeslagen op je telefoon').waitFor()
  await expect(page.getByText('Je hebt nu geen internet.')).toBeVisible()
  await expect(page.getByText('Wacht op internet')).toBeVisible()
  await shot(page, '5.17-opgeslagen-zonder-internet')

  // Nog steeds niets aangekomen bij de server terwijl we offline zijn (via page.request,
  // dat los staat van de offline-emulatie van de pagina zelf).
  let completion = await (await page.request.get(`/api/athlete/trainings/${trainingId}`)).json()
  expect(completion.completion).toBeNull()

  // Terug online: de wachtrij moet zichzelf legen zonder dat de atleet iets hoeft te doen.
  await page.context().setOffline(false)
  await page.goto('/vandaag')
  await expect.poll(async () => {
    completion = await (await page.request.get(`/api/athlete/trainings/${trainingId}`)).json()
    return completion.completion?.status
  }).toBe('gedaan')

  await athleteCtx.dispose()
})
