import { test, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach: week kiezen en week kopiëren', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`
  await page.goto('/inloggen')
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Tempo 300m', date: '2026-12-02', time: '17:30', group_id: groupId },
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

  const copyCount = await page.request.get('/api/trainings?week=2026-W50').then((r) => r.json())
  if (copyCount.trainings.length === 0) throw new Error('Kopie niet gevonden in week 50')
})
