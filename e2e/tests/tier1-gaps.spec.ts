import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach: eerste keer (0 groepen) toont onboarding-checklist, verdwijnt na groep aanmaken', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.getByText('Welkom, Mark').waitFor()
  await page.getByText('Nog 3 stappen').waitFor()
  await shot(page, '2.15-eerste-keer-coach')

  await page.getByText('Maak een groep').click()
  await page.getByText('Nieuwe groep').waitFor()
  await page.getByLabel('Naam van de groep').fill('Sprintgroep')
  await page.getByRole('button', { name: 'Groep aanmaken' }).click()
  await page.waitForURL(/\/groep\/\d+\/uitnodigen/)

  await page.goto('/overzicht')
  await expect(page.getByText('Nog 3 stappen')).not.toBeVisible()
  await page.getByRole('heading', { name: 'Overzicht' }).waitFor()

  const groups = await (await page.request.get('/api/groups')).json()
  expect(groups.groups).toHaveLength(1)
  expect(groups.groups[0].name).toBe('Sprintgroep')
})

test('coach: presentie CSV-export en atleetprofiel-voortgangsgrafiek', async ({ page, request: coachRequest }) => {
  const stamp = Date.now()
  const coachEmail = `mark2-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-${stamp}@voorbeeld.nl`

  await coachRequest.post('/api/auth/register', {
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

  // Atleet in een losse request-context (eigen cookie-jar).
  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  await athleteCtx.post('/api/links/request', { data: { coach_id: coachId } })
  const linkId = (await (await page.request.get('/api/links/requests')).json()).requests[0].id
  await page.request.post(`/api/links/${linkId}/accept`, { data: { group_id: groupId } })

  // Een afgeronde training met een numeriek resultaat, zodat de voortgangsgrafiek data heeft.
  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m', date: '2026-11-09', time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await page.request.post(`/api/blocks/${blockId}/exercises`, { data: { name: '300m tempo', sets: 4, reps: '300m', rest: '5:00' } })
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  const athleteId = (await (await athleteCtx.get('/api/auth/me')).json()).user.id
  await athleteCtx.post('/api/completions', { data: { training_id: trainingId, status: 'gedaan', perceived_effort: 7 } })
  const trainingDetail = await (await athleteCtx.get(`/api/athlete/trainings/${trainingId}`)).json()
  const schemaRowId = trainingDetail.blocks[0].exercises[0].rows[0].schemaRowId
  await athleteCtx.post('/api/completions', {
    data: { training_id: trainingId, status: 'gedaan', results: [{ schema_row_id: schemaRowId, result_value: '44,1' }] },
  })

  await page.goto(`/atleet/${athleteId}`)
  await page.getByText('300m tempo · gemiddelde').waitFor()
  await expect(page.getByText('44,1')).toBeVisible()
  await shot(page, '3.8-atleetprofiel-grafiek')

  await page.goto('/presentie')
  await page.getByText('Presentie', { exact: true }).waitFor()
  await shot(page, '3.4-presentie')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporteren (CSV)' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('presentie-maand.csv')

  await athleteCtx.dispose()
})

test('atleet: "zelfde als vorige keer" slaat de klachten-stap over', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
  const coachEmail = `mark3-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne2-${stamp}@voorbeeld.nl`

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

  const training1 = await coachCtx.post('/api/trainings', { data: { title: 'Tempo A', date: '2026-11-20', time: '17:30', group_id: groupId } })
  const { id: trainingId1 } = await training1.json()
  await coachCtx.post(`/api/trainings/${trainingId1}/publish`, { data: { group_id: groupId } })

  // Eerste afronding: Deels + klacht (enkel/stijfheid/6).
  await page.goto(`/afronden/${trainingId1}`)
  await page.getByText('Deels', { exact: true }).click()
  await page.getByRole('button', { name: '6', exact: true }).click()
  await page.getByRole('button', { name: 'Volgende' }).click()
  await page.getByText('Stap 2 van 4').waitFor()
  await page.locator('.cursor-pointer').click({ position: { x: 20, y: 190 } })
  await page.locator('button', { hasText: /^(Kuit|Scheen|Enkel|Voet)/ }).first().click()
  await page.getByRole('button', { name: '6', exact: true }).click()
  await page.getByText('Stijfheid', { exact: true }).click()
  await page.getByRole('button', { name: 'Volgende' }).click()
  await page.getByRole('button', { name: 'Volgende' }).click()
  await page.getByRole('button', { name: 'Versturen naar coach' }).click()
  await page.getByText('Verstuurd naar je coach').waitFor()

  // Tweede training + afronding: nu moet "Zelfde als vorige keer?" verschijnen.
  const training2 = await coachCtx.post('/api/trainings', { data: { title: 'Tempo B', date: '2026-11-21', time: '17:30', group_id: groupId } })
  const { id: trainingId2 } = await training2.json()
  await coachCtx.post(`/api/trainings/${trainingId2}/publish`, { data: { group_id: groupId } })

  await page.goto(`/afronden/${trainingId2}`)
  await page.getByText('Gestopt', { exact: true }).click()
  await page.getByRole('button', { name: '5', exact: true }).click()
  await page.getByRole('button', { name: 'Volgende' }).click()
  await page.getByText('Zelfde als vorige keer?').waitFor()
  await expect(page.getByText(/Stijfheid/)).toBeVisible()
  await shot(page, '5.3-afronden-klachten-zelfde-als-vorige-keer')

  await page.getByRole('button', { name: 'Ja, zelfde' }).click()
  await page.getByText('Stap 3 van 4').waitFor()
  await page.getByRole('button', { name: 'Volgende' }).click()
  await page.getByRole('button', { name: 'Versturen naar coach' }).click()
  await page.getByText('Verstuurd naar je coach').waitFor()

  await coachCtx.dispose()
})
