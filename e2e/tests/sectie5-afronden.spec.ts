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

test('atleet: training snel afronden (Gedaan)', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
  const { coachCtx, groupId } = await setupAthleteWithCoach(page, athleteRequest, stamp)

  const trainingRes = await coachCtx.post('/api/trainings', {
    data: { title: 'Tempo 300m', date: '2026-11-20', time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto(`/afronden/${trainingId}`)
  await page.getByText('Klaar in 2 tikken').waitFor()
  await shot(page, '5.1-afronden-snel')

  await page.getByRole('button', { name: '8', exact: true }).click()
  await page.getByRole('button', { name: 'Versturen naar coach' }).click()
  await page.getByText('Verstuurd naar je coach').waitFor()
  await shot(page, '5.6-verzonden')

  const completions = await (await coachCtx.get('/api/completions')).json()
  const mine = completions.completions.find((c: { trainingTitle: string }) => c.trainingTitle === 'Tempo 300m')
  expect(mine.status).toBe('gedaan')

  await coachCtx.dispose()
})

test('atleet: training afronden met klacht en resultaten (Deels)', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now() + 1
  const { coachCtx, groupId } = await setupAthleteWithCoach(page, athleteRequest, stamp)

  const trainingRes = await coachCtx.post('/api/trainings', {
    data: { title: 'Tempo 4x300m', date: '2026-11-21', time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await coachCtx.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await coachCtx.post(`/api/blocks/${blockId}/exercises`, { data: { name: 'Tempo 4x300m', sets: 4, reps: '300m', intensity_type: 'tijd', intensity_value: '43 s', rest: '5:00' } })
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto(`/afronden/${trainingId}`)
  await page.getByText('Deels', { exact: true }).click()
  await page.getByText('Stap 1 van 4').waitFor()
  await shot(page, '5.2-afronden-hoe-ging-het')
  await page.getByRole('button', { name: '7', exact: true }).click()
  await page.getByPlaceholder(/gezwommen/).fill('Kuit voelde strak na rep 3')
  await page.getByRole('button', { name: 'Volgende' }).click()

  await page.getByText('Stap 2 van 4').waitFor()
  await shot(page, '5.3-afronden-klachten')
  await page.locator('.cursor-pointer').click({ position: { x: 20, y: 190 } })
  await page.locator('button', { hasText: /^(Kuit|Scheen|Enkel|Voet)/ }).first().click()
  await page.getByText('hoeveel pijn?').waitFor()
  await page.getByRole('button', { name: '6', exact: true }).click()
  await page.getByText('Stijfheid', { exact: true }).click()
  await page.getByRole('button', { name: 'Volgende' }).click()

  await page.getByText('Stap 3 van 4').waitFor()
  await shot(page, '5.4-afronden-resultaten')
  await page.getByRole('button', { name: 'Volgende' }).click()

  await page.getByText('Stap 4 van 4').waitFor()
  await shot(page, '5.5-afronden-versturen')
  await expect(page.getByText(/Kuit.*6\/10/)).toBeVisible()
  await page.getByRole('button', { name: 'Versturen naar coach' }).click()
  await page.getByText('Verstuurd naar je coach').waitFor()

  const completion = await (await coachCtx.get('/api/completions')).json()
  const mine = completion.completions.find((c: { trainingTitle: string }) => c.trainingTitle === 'Tempo 4x300m')
  expect(mine.status).toBe('deels')
  expect(mine.hasComplaint).toBe(true)

  await coachCtx.dispose()
})

test('atleet: nog invullen toont openstaande trainingen', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now() + 2
  const { coachCtx, groupId } = await setupAthleteWithCoach(page, athleteRequest, stamp)

  await coachCtx.post('/api/trainings', { data: { title: 'Duurloop', date: '2020-01-06', time: '09:00', group_id: groupId } })
  const allTrainings = await (await coachCtx.get(`/api/trainings?week=2020-W02`)).json()
  const training = allTrainings.trainings[0]
  await coachCtx.post(`/api/trainings/${training.id}/publish`, { data: { group_id: groupId } })

  await page.goto('/nog-invullen')
  await page.getByText('Duurloop').waitFor()
  await shot(page, '5.7-nog-invullen')

  await coachCtx.dispose()
})

test('atleet: afronding wijzigen binnen 24 uur, geweigerd daarna', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now() + 3
  const { coachCtx, groupId } = await setupAthleteWithCoach(page, athleteRequest, stamp)

  const today = new Date().toISOString().slice(0, 10)
  const trainingRes = await coachCtx.post('/api/trainings', {
    data: { title: 'Tempo 300m', date: today, time: '23:59', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto(`/afronden/${trainingId}`)
  await page.getByText('Klaar in 2 tikken').waitFor()
  await page.getByRole('button', { name: '6', exact: true }).click()
  await page.getByRole('button', { name: 'Versturen naar coach' }).click()
  await page.getByText('Verstuurd naar je coach').waitFor()

  await page.getByRole('button', { name: 'Afronding wijzigen' }).click()
  await page.getByText('Kan tot 24 uur na de training').waitFor()
  await shot(page, '5.16-afronding-wijzigen')
  await page.getByText('Deels', { exact: true }).click()
  await page.getByRole('button', { name: 'Wijziging opslaan' }).click()
  await page.waitForURL(`**/training/${trainingId}/terugkijken`)
  await page.getByText('Jouw afronding').waitFor()
  await expect(page.getByText('Deels', { exact: true })).toBeVisible()

  // Een training van ver in het verleden: het 24-uursvenster is al gesloten.
  const oldTrainingRes = await coachCtx.post('/api/trainings', {
    data: { title: 'Oude training', date: '2020-01-01', time: '10:00', group_id: groupId },
  })
  const { id: oldTrainingId } = await oldTrainingRes.json()
  await coachCtx.post(`/api/trainings/${oldTrainingId}/publish`, { data: { group_id: groupId } })
  await page.request.post('/api/completions', { data: { training_id: oldTrainingId, status: 'gedaan' } })

  await page.goto(`/afronding/${oldTrainingId}/wijzigen`)
  await page.getByText('Deels', { exact: true }).click()
  await page.getByRole('button', { name: 'Wijziging opslaan' }).click()
  await page.getByText(/langer dan 24 uur/).waitFor()

  await coachCtx.dispose()
})
