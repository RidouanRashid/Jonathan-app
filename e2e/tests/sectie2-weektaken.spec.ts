import { test, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// isoWeekKey()/startOfIsoWeek()/addWeeks() uit lib/isoWeek.ts, hier herhaald omdat de e2e-tests
// geen cross-package import van de frontend-broncode gebruiken (zie andere tests in dit bestand).
function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}
function startOfIsoWeek(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay() || 7
  d.setDate(d.getDate() - day + 1)
  d.setHours(0, 0, 0, 0)
  return d
}

test('coach: week kiezen en week kopiëren', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`
  await page.goto('/inloggen')
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  // Lokale datum, geen toISOString() (zie lib/isoWeek.ts).
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m', date: today, time: '17:30', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto('/planning')
  await page.getByText('Week kopiëren').waitFor()

  // 2.3 Week kiezen: open de kalender en kies een andere week (de 2e rij = niet-huidige week).
  await page.getByRole('button', { name: /^Week \d+/ }).click()
  await page.getByText('Ga naar week').waitFor()
  await shot(page, '2.3-week-kiezen')
  await page.locator('[role="dialog"] button.grid').nth(1).click()
  await page.getByRole('button', { name: /Naar week/ }).click()
  await page.getByRole('button', { name: /^Week \d+/ }).waitFor()

  // Terug naar de week met de training, dan "Week kopiëren".
  await page.goto('/planning')
  await page.getByText('Tempo 300m').waitFor()
  await page.getByText('Week kopiëren').click()
  await page.waitForURL('**/planning/week-kopieren')
  await page.getByText('WAT KOPIEER JE').waitFor()
  await shot(page, '2.4-week-kopieren')

  await page.getByText(/^Week \d+$/).first().click()
  await page.getByRole('button', { name: /Kopiëren naar/ }).click()
  await page.getByText(/trainingen gekopieerd/).waitFor()
  await page.waitForURL('**/planning')

  // De eerste chip in "Week kopiëren" is altijd "huidige week + 1" (WeekCopy.tsx: options[0]),
  // niet gekoppeld aan de week van de training zelf.
  const nextWeek = new Date(startOfIsoWeek(now))
  nextWeek.setDate(nextWeek.getDate() + 7)
  const targetWeek = isoWeekKey(nextWeek)
  const copyCount = await page.request.get(`/api/trainings?week=${targetWeek}`).then((r) => r.json())
  if (copyCount.trainings.length === 0) throw new Error(`Kopie niet gevonden in week ${targetWeek}`)
})
