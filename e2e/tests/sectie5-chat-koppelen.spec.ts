import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('atleet: training koppelen aan een chatbericht', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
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

  const trainingRes = await coachCtx.post('/api/trainings', {
    data: { title: 'Tempo 4x300m', date: '2026-11-20', time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })
  await page.request.post('/api/completions', { data: { training_id: trainingId, status: 'deels', perceived_effort: 8 } })

  await page.goto('/chat')
  await page.getByText('coaches').waitFor()
  await shot(page, '5.18-chats')

  const chatRes = await page.request.get(`/api/chats/with/${coachId}`)
  const { chatId } = await chatRes.json()
  await page.goto(`/chat/${chatId}`)

  await expect(page.getByRole('button', { name: 'Komt goed', exact: true })).toBeVisible()
  await shot(page, '5.8-chat-met-coach')

  await page.getByRole('button', { name: 'Toevoegen' }).click()
  await page.getByText('Toevoegen aan je bericht').waitFor()
  await shot(page, '5.19-toevoegen-aan-bericht')

  await page.getByRole('button', { name: 'Training' }).click()
  await page.getByText('Over welke training?').waitFor()
  await shot(page, '5.9-training-koppelen')
  await page.getByText('Tempo 4x300m').click()

  await page.getByText('Over: Tempo 4x300m').waitFor()
  await page.getByPlaceholder('Typ een bericht…').fill('Waarom haalde ik rep 4 niet meer in tempo?')
  await page.getByRole('button', { name: 'Versturen' }).click()
  await expect(page.getByText('Over: Tempo 4x300m')).not.toBeVisible()

  // Het trainingkaartje in de verstuurde bubbel toont nu datum · status · zwaarte.
  await page.getByText('Tempo 4x300m').waitFor()
  await expect(page.getByText(/deels.*zwaarte 8/)).toBeVisible()
  await shot(page, '5.8-chat-trainingkaartje')

  const messages = await (await coachCtx.get(`/api/chats/${chatId}/messages`)).json()
  const last = messages.messages[messages.messages.length - 1]
  expect(last.trainingTitle).toBe('Tempo 4x300m')
  expect(last.completionStatus).toBe('deels')
  expect(last.perceivedEffort).toBe(8)
  expect(last.body).toBe('Waarom haalde ik rep 4 niet meer in tempo?')

  await coachCtx.dispose()
})
