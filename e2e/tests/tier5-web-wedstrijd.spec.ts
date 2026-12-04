import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 9.20 "Wedstrijd invullen & nieuw PR" (node 205:2558): laptop/web legt dit als eigen
// pagina op dezelfde /wedstrijd/afronden/:trainingId route neer i.p.v. Figma's modaal
// venster. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('atleet: laptop/web Wedstrijd invullen levert een nieuw PR op en gaat terug naar Mijn PR\'s', async ({ page, request: athleteRequest }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webwed-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webwed-${stamp}@voorbeeld.nl`

  const coachCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await coachCtx.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const coachId = (await (await coachCtx.get('/api/auth/me')).json()).user.id
  const groupRes = await coachCtx.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  await page.request.post('/api/auth/register', {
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
    data: { title: '400m', date: '2026-11-29', location: 'Indoor Apeldoorn', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  await coachCtx.put(`/api/trainings/${trainingId}`, { data: { is_competition: true } })
  await coachCtx.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto(`/wedstrijd/afronden/${trainingId}`)
  await page.getByRole('heading', { name: 'Wedstrijd invullen' }).waitFor()
  await page.getByRole('textbox', { name: 'Tijd' }).fill('55,40')
  await shot(page, '9.20-wedstrijd-invullen-web')

  await page.getByRole('button', { name: 'Finale', exact: true }).click()
  await page.getByLabel('Plaats (optioneel)').fill('2e')
  await page.getByRole('button', { name: 'Opslaan' }).click()
  await expect(page.getByText('🎉 Nieuw PR!')).toBeVisible()
  await expect(page.locator(':visible', { hasText: '55,40' }).first()).toBeVisible()
  await shot(page, '9.20-wedstrijd-invullen-web-nieuw-pr')

  await page.getByRole('button', { name: "Naar Mijn PR's" }).click()
  await page.waitForURL('**/prs')
  await expect(page.locator(':visible', { hasText: '55,40' }).first()).toBeVisible()
  await shot(page, '9.20-wedstrijd-invullen-web-opgeslagen')

  const prs = await (await page.request.get('/api/prs')).json()
  expect(prs.prs.find((p: { exerciseName: string }) => p.exerciseName === '400m').value).toBe('55,40')

  // Tweede wedstrijd, langzamer resultaat: geen nieuw PR, direct terug naar Mijn PR's.
  const training2Res = await coachCtx.post('/api/trainings', { data: { title: '400m', date: '2026-11-30', group_id: groupId } })
  const { id: trainingId2 } = await training2Res.json()
  await coachCtx.put(`/api/trainings/${trainingId2}`, { data: { is_competition: true } })
  await coachCtx.post(`/api/trainings/${trainingId2}/publish`, { data: { group_id: groupId } })

  await page.goto(`/wedstrijd/afronden/${trainingId2}`)
  await page.getByRole('textbox', { name: 'Tijd' }).fill('56,00')
  await page.getByRole('button', { name: 'Opslaan' }).click()
  await page.waitForURL('**/prs')
  await expect(page.getByText('🎉 Nieuw PR!')).not.toBeVisible()

  const prsAfter = await (await page.request.get('/api/prs')).json()
  expect(prsAfter.prs.find((p: { exerciseName: string }) => p.exerciseName === '400m').value).toBe('55,40')

  await coachCtx.dispose()
})
