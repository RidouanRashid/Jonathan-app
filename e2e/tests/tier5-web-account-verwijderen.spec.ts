import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.26/9.24 "Account verwijderen" (nodes 203:3445 en 206:3630): gecentreerde kaart,
// gedeeld tussen coach en atleet (AccountDelete.tsx/AccountDeleteDesktop.tsx). Gaat
// rechtstreeks naar /account/verwijderen i.p.v. via /profiel te navigeren, omdat de
// coach/atleet desktop-Profiel-pagina's (eerdere sessie) nog niet volledig
// viewport-onafhankelijk getest zijn — zie docs/screens.md voor die bekende, losstaande
// gaten. Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Account verwijderen toont echte gevolgen-aantallen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webaccdel-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-webaccdel-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')
  const coachId = (await (await page.request.get('/api/auth/me')).json()).user.id
  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()

  const link = await page.request.get(`/api/groups/${groupId}/join-link`)
  const { code } = await link.json()
  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', is_athlete: true },
  })
  await athleteCtx.post('/api/groups/join', { data: { code } })

  await page.goto('/account/verwijderen')
  await page.getByRole('heading', { name: 'Account verwijderen?' }).waitFor()
  await expect(page.getByText('1 atleten worden ontkoppeld')).toBeVisible()
  await expect(page.getByText('1 groepen en je geplande trainingen verdwijnen')).toBeVisible()
  await shot(page, '8.26-account-verwijderen-web')

  const deleteButton = page.getByRole('button', { name: 'Definitief verwijderen' })
  await expect(deleteButton).toBeDisabled()
  await page.getByPlaceholder('VERWIJDER').fill('VERWIJDER')
  await expect(deleteButton).toBeEnabled()
  await deleteButton.click()
  await page.waitForURL('**/welkom')

  const meAfterDelete = await (await page.request.get('/api/auth/me')).json()
  expect(meAfterDelete.user).toBeNull()

  void coachId
  await athleteCtx.dispose()
})

test('atleet: laptop/web Account verwijderen toont geen coach-gevolgen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const athleteEmail = `sanne-webaccdel2-${stamp}@voorbeeld.nl`
  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.goto('/account/verwijderen')
  await page.getByRole('heading', { name: 'Account verwijderen?' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'worden ontkoppeld' })).toHaveCount(0)
})
