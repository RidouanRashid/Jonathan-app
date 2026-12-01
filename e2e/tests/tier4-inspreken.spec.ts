import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 5.4/5.5 "Inspreken": de Web Speech API heeft geen microfoon/netwerk-backing in een
// headless testomgeving, dus simuleren we 'm met een nep-constructor die synchroon een
// vast transcript teruggeeft zodra .start() wordt aangeroepen — zo testen we de echte
// komma-verdeel-logica (lib/Afronden.tsx::inspreken) zonder een echte microfoon nodig te
// hebben.
const FAKE_SPEECH_RECOGNITION = `
  class FakeSpeechRecognition {
    start() {
      setTimeout(() => {
        this.onresult?.({ results: [[{ transcript: '42 6, 42 9, gestopt' }]] })
        this.onend?.()
      }, 50)
    }
  }
  window.SpeechRecognition = FakeSpeechRecognition
  window.webkitSpeechRecognition = FakeSpeechRecognition
`

test('atleet spreekt resultaten in; worden verdeeld over de regels', async ({ page, request: athleteRequest }) => {
  const stamp = Date.now()
  const coachEmail = `mark-inspreken-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-inspreken-${stamp}@voorbeeld.nl`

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
  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Tempo', block_type: 'baan' } })
  const { id: blockId } = await blockRes.json()
  const exerciseRes = await page.request.post(`/api/blocks/${blockId}/exercises`, { data: { name: '300m' } })
  const { id: exerciseId } = await exerciseRes.json()
  await page.request.post(`/api/exercises/${exerciseId}/series`, {
    data: { series: [{ intensity_value: '42-43 s' }, { intensity_value: '42-43 s' }, { intensity_value: '42-43 s' }] },
  })

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.context().clearCookies()
  await page.addInitScript(FAKE_SPEECH_RECOGNITION)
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
  await page.getByText('Deels', { exact: true }).click()
  await page.getByText('Stap 1 van 4').waitFor()
  await page.getByRole('button', { name: '7', exact: true }).click()
  await page.getByRole('button', { name: 'Volgende' }).click()

  await page.getByText('Stap 2 van 4').waitFor()
  await page.getByRole('button', { name: 'Volgende' }).click()

  await page.getByText('Stap 3 van 4').waitFor()
  await page.getByText('Inspreken').waitFor()
  await shot(page, '5.4-resultaten-inspreken')
  // "Luistert…" is een kort overgangsmoment (de nep-herkenning rondt al na 50ms af) en dus
  // te racy om hard op te wachten — de eindwaarden in de velden bewijzen de komma-
  // verdeel-logica net zo goed.
  await page.getByRole('button', { name: 'Inspreken', exact: true }).click()

  const inputs = page.locator('input[placeholder="—"]')
  await expect(inputs.nth(0)).toHaveValue('42 6')
  await expect(inputs.nth(1)).toHaveValue('42 9')
  await expect(inputs.nth(2)).toHaveValue('gestopt')

  await athleteCtx.dispose()
})
