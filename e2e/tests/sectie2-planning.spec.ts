import { test, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach: overzicht en weekplanning met echte data', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`

  // Eerst een pagina laden zodat page.request dezelfde origin/cookiejar gebruikt als de
  // browsercontext (de losse `request`-fixture deelt GEEN cookies met `page`).
  await page.goto('/inloggen')

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })

  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep', discipline: '100m-400m' } })
  const { id: groupId } = await groupRes.json()

  // Lokale datum, geen toISOString() (dat zou in een tijdzone ten oosten van UTC, zoals
  // Nederland, een dag kunnen terugschuiven — zie lib/isoWeek.ts).
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m + kracht', date: today, time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()

  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, {
    data: { title: 'Tempo', block_type: 'baan' },
  })
  const { id: blockId } = await blockRes.json()

  await page.request.post(`/api/blocks/${blockId}/exercises`, {
    data: { name: '300m', series_mode: 'gelijk', sets: 4, reps: '1', intensity_type: 'time', intensity_value: '42-43 s', rest: '5:00' },
  })

  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId, notify_athletes: true } })

  await page.goto('/overzicht')
  await page.getByText('Tempo 300m + kracht').waitFor()
  await shot(page, '2.1-overzicht-coach')

  await page.goto('/planning')
  await page.getByText('Sprintgroep').waitFor()
  await shot(page, '2.2-weekplanning')
})
