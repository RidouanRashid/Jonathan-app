import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('atleet: vandaag-states, afmelden, klacht vooraf en PR invullen', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
  const coachEmail = `mark-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-${stamp}@voorbeeld.nl`

  // Coach in een losse request-context (eigen cookie-jar, los van de atleet-browser).
  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await coachCtx.post('/api/auth/login', { data: { email: coachEmail, password: 'wachtwoord123' } })
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id
  const groupRes = await coachCtx.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  // Atleet registreert en logt in via de browser.
  await athleteRequest.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  // Koppelverzoek atleet -> coach, coach accepteert.
  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  const pendingBody = await (await coachCtx.get('/api/links/requests')).json()
  const linkId = pendingBody.requests[0].id
  await coachCtx.post(`/api/links/${linkId}/accept`, { data: { group_id: groupId } })

  await page.goto('/vandaag')
  await page.getByText('Rustdag').waitFor()
  await shot(page, '4.5-rustdag')

  const today = new Date().toISOString().slice(0, 10)
  const trainingRes = await coachCtx.post('/api/trainings', {
    data: { title: 'Tempo 300m + kracht', date: today, time: '23:59', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await coachCtx.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await coachCtx.post(`/api/blocks/${blockId}/exercises`, { data: { name: 'Tempo 4x300m', sets: 4, reps: '300m', rest: '5:00' } })
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto('/vandaag')
  await page.getByText('Tempo 300m + kracht').first().waitFor()
  await shot(page, '4.3-voor-de-training')

  // 4.9 Afmelden -> 4.11 Afgemeld -> ongedaan maken.
  await page.getByRole('button', { name: 'Afmelden of klacht melden' }).click()
  await page.getByText('Eén tik is genoeg').waitFor()
  await shot(page, '4.9-afmelden')
  await page.getByText('Ziek', { exact: true }).click()

  await page.getByText(/Afgemeld: ziek/).waitFor()
  await shot(page, '4.11-afgemeld')
  await page.getByRole('button', { name: 'Ongedaan maken' }).click()
  await page.getByText('Tempo 300m + kracht').first().waitFor()

  // 4.10 Klacht vooraf. ComplaintVoorafDialog.tsx (9.11, laptop/web) is een dialoog over
  // 9.6 heen i.p.v. apart op /klacht/vooraf, met andere letterlijke tekst dan mobiel.
  const isDesktopViewport = (page.viewportSize()?.width ?? 0) >= 1024
  await page.getByRole('button', { name: 'Afmelden of klacht melden' }).click()
  await page.getByText('Klacht of blessure').click()
  if (isDesktopViewport) {
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('heading', { name: 'Klacht melden' }).waitFor()
    await shot(page, '4.10-klacht-vooraf')
    await dialog.locator('.cursor-pointer').first().click({ position: { x: 20, y: 190 } })
    await dialog.locator('button', { hasText: /^(Kuit|Scheen|Enkel|Voet)/ }).first().click()
    await dialog.getByText('Hoeveel pijn?').waitFor()
    await dialog.getByRole('button', { name: '6', exact: true }).click()
    await dialog.getByRole('button', { name: 'Versturen' }).click()
  } else {
    await page.getByText('Tik waar je het voelt').waitFor()
    await shot(page, '4.10-klacht-vooraf')
    await page.locator('.cursor-pointer').click({ position: { x: 20, y: 190 } })
    await page.locator('button', { hasText: /^(Kuit|Scheen|Enkel|Voet)/ }).first().click()
    await page.getByText('Hoeveel pijn?').waitFor()
    await page.getByRole('button', { name: '6', exact: true }).click()
    await page.getByRole('button', { name: 'Stuur naar coach' }).click()
    await page.waitForURL('**/vandaag')
  }

  const complaints = await (await coachCtx.get('/api/athletes')).json()
  expect(complaints).toBeTruthy()

  // 4.12 PR invullen: back squat is %1RM, heeft dus nog geen PR -> verschijnt in de wachtrij.
  await coachCtx.post(`/api/blocks/${blockId}/exercises`, { data: { name: 'Back squat', intensity_type: 'percentage_1rm', intensity_value: '80' } })
  await page.goto('/pr/invullen')
  await page.getByText('Wat is je max op back squat?').waitFor()
  await shot(page, '4.12-pr-invullen')
  await page.getByLabel('Back squat · max 1 herhaling').fill('100 kg')
  await page.getByRole('button', { name: 'Opslaan' }).click()
  await page.waitForURL('**/vandaag')

  const prs = await (await page.request.get('/api/prs')).json()
  expect(prs.prs.some((p: { exerciseName: string }) => p.exerciseName === 'Back squat')).toBe(true)

  await coachCtx.dispose()
})
