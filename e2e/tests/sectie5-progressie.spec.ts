import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('atleet: progressie (lopen/kracht) en mijn PR\'s', async ({ page }) => {
  const stamp = Date.now()
  // Lokale datum, geen toISOString() (zie lib/isoWeek.ts).
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const email = `sanne-${stamp}@voorbeeld.nl`
  const coachEmail = `mark-progressie-${stamp}@voorbeeld.nl`
  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.request.post('/api/prs', { data: { exercise_name: '400m', value: '55,40', category: 'lopen' } })
  await page.request.post('/api/prs', { data: { exercise_name: 'Back squat', value: '100 kg', category: 'kracht', is_estimated: false } })

  // 5.10 "Kilometers per week": een voltooide duurloop (1000m, 2 sets, intensity_type 'time')
  // vandaag moet als 2 km in de huidige week verschijnen; een korte 300m-tempo-herhaling
  // (onder de 800m-grens) mag niet meetellen.
  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const groupRes = await coachCtx.post('/api/groups', { data: { name: 'Duurgroep' } })
  const { id: groupId } = await groupRes.json()
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id
  const trainingRes = await coachCtx.post('/api/trainings', { data: { title: 'Duurloop', date: today, group_id: groupId } })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await coachCtx.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Baan', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  await coachCtx.post(`/api/blocks/${blockId}/exercises`, { data: { name: 'Duurloop', sets: 2, reps: '1000m', intensity_type: 'time' } })
  await coachCtx.post(`/api/blocks/${blockId}/exercises`, { data: { name: '300m tempo', sets: 4, reps: '300m', intensity_type: 'time' } })

  await page.request.post('/api/links/request', { data: { coach_id: coachId } })
  const linkRequests = await (await coachCtx.get('/api/links/requests')).json()
  await coachCtx.post(`/api/links/${linkRequests.requests[0].id}/accept`, { data: { group_id: groupId } })
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await page.request.post('/api/completions', { data: { training_id: trainingId, status: 'gedaan', perceived_effort: 5 } })

  await page.goto('/progressie')
  await page.getByText('Persoonlijke records').waitFor()
  await expect(page.getByText('55,40')).toBeVisible()
  await expect(page.getByText('Kilometers per week')).toBeVisible()
  await shot(page, '5.10-progressie')

  const profile = await (await page.request.get('/api/athlete/profile')).json()
  expect(profile.kmPerWeek.at(-1).km).toBe(2)

  await coachCtx.dispose()

  await page.getByRole('button', { name: 'Kracht' }).click()
  await page.getByText('Rekenhulp').waitFor()
  await expect(page.getByText('85% → 85 kg')).toBeVisible()
  await shot(page, '5.11-progressie-kracht')

  await page.goto('/prs')
  await page.getByText('LOPEN').waitFor()
  await expect(page.getByText('400m', { exact: true })).toBeVisible()
  await expect(page.getByText('Back squat', { exact: true })).toBeVisible()
  await shot(page, '5.12-mijn-prs')
})
