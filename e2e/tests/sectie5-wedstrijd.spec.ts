import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

async function setupAthleteWithCoach(page: Page, athleteRequest: Page['request'], stamp: number) {
  const coachEmail = `mark-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-${stamp}@voorbeeld.nl`

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await coachCtx.post('/api/auth/login', { data: { email: coachEmail, password: 'wachtwoord123' } })
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id
  const groupRes = await coachCtx.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  await athleteRequest.post('/api/auth/register', {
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

  return { coachCtx, groupId }
}

test('coach: training markeren als wedstrijd', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()
  const trainingRes = await page.request.post('/api/trainings', { data: { title: '400m', date: '2026-12-05', group_id: groupId } })
  const { id: trainingId } = await trainingRes.json()

  await page.goto(`/training/${trainingId}/bewerken`)
  await page.getByText('Dit is een wedstrijd').waitFor()
  await Promise.all([
    page.waitForResponse((r) => r.url().includes(`/api/trainings/${trainingId}`) && r.request().method() === 'PUT'),
    page.getByRole('checkbox').click(),
  ])

  const training = await (await page.request.get(`/api/trainings/${trainingId}`)).json()
  expect(training.isCompetition).toBe(true)
})

test('atleet: wedstrijd afronden levert een nieuw PR op, een langzamere poging niet', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now() + 1
  const { coachCtx, groupId } = await setupAthleteWithCoach(page, athleteRequest, stamp)

  const trainingRes = await coachCtx.post('/api/trainings', {
    data: { title: '400m', date: '2026-11-29', location: 'Indoor Apeldoorn', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await coachCtx.put(`/api/trainings/${trainingId}`, { data: { is_competition: true } })
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto(`/wedstrijd/afronden/${trainingId}`)
  await page.getByText('JE TIJD').waitFor()
  await shot(page, '5.14-wedstrijd-afronden')

  await page.locator('input[inputmode=decimal]').fill('55,40')
  await page.getByRole('button', { name: 'Finale', exact: true }).click()
  await page.getByLabel('Plaats (optioneel)').fill('2e')
  await page.getByRole('button', { name: 'Opslaan' }).click()

  await page.waitForURL('**/pr/nieuw')
  await page.getByText('Nieuw PR!').waitFor()
  await expect(page.getByText('55,40', { exact: true })).toBeVisible()
  await shot(page, '5.15-nieuw-pr')
  await page.getByRole('button', { name: 'Klaar' }).click()
  await page.waitForURL('**/vandaag')

  const prs = await (await page.request.get('/api/prs')).json()
  expect(prs.prs.find((p: { exerciseName: string }) => p.exerciseName === '400m').value).toBe('55,40')

  // Tweede wedstrijd, langzamer resultaat: geen nieuw PR.
  const training2Res = await coachCtx.post('/api/trainings', { data: { title: '400m', date: '2026-11-30', group_id: groupId } })
  const { id: trainingId2 } = await training2Res.json()
  await coachCtx.put(`/api/trainings/${trainingId2}`, { data: { is_competition: true } })
  await coachCtx.post(`/api/trainings/${trainingId2}/publish`, { data: { group_id: groupId } })

  await page.goto(`/wedstrijd/afronden/${trainingId2}`)
  await expect(page.getByText(/Sneller dan je PR/)).not.toBeVisible()
  await page.locator('input[inputmode=decimal]').fill('56,00')
  await page.getByRole('button', { name: 'Opslaan' }).click()
  await page.waitForURL('**/vandaag')

  const prsAfter = await (await page.request.get('/api/prs')).json()
  expect(prsAfter.prs.find((p: { exerciseName: string }) => p.exerciseName === '400m').value).toBe('55,40')

  await coachCtx.dispose()
})
