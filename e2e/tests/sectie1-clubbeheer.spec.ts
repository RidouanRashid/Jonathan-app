import { test, expect, request, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 1.12/8.27 "Wachten op goedkeuring club" / 8.28 "Clubbeheer – coaches": een coach wordt
// alleen 'pending' als hij zich via een echte uitnodigingslink van een bestaande club
// aanmeldt (nooit via een toevallig gelijke vrije-tekst clubnaam, zie migratie 026) — zie
// ClubControllerTest.php voor de backend-dekking. Laptop-only: de mobiele /registreren-route
// leest de rol alleen uit navigatie-state (gezet door /welkom), niet uit de query-string, dus
// een directe `page.goto('/registreren?club=...')` zou op mobiel altijd het atleet-formulier
// tonen. RegisterDesktop.tsx heeft wél een in-pagina rol-toggle, dus die testen we hier.
test('coach: clubbeheer starten, uitnodigingslink, nieuwe coach wacht op goedkeuring, daarna vindbaar', async ({
  page,
  browser,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'rol komt alleen via navigatie-state binnen, direct een query-string openen werkt alleen op de desktop-toggle')
  const stamp = Date.now()
  const adminEmail = `mark-club-${stamp}@voorbeeld.nl`
  const clubName = `Clubbeheer Test ${stamp}`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: adminEmail, password: 'wachtwoord123', is_coach: true, club_name: clubName },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(adminEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.goto('/profiel')
  await page.getByRole('button', { name: 'Clubbeheer' }).click()
  await page.getByText('Clubbeheer starten').waitFor()
  await shot(page, 'clubbeheer-starten')

  await page.getByRole('button', { name: `Beheerder worden van ${clubName}` }).click()
  await page.getByText('Coaches goedkeuren').waitFor()
  await shot(page, '8.28-clubbeheer-coaches')

  await page.getByRole('button', { name: 'Link maken' }).click()
  const linkText = await page.locator('p.text-accent.break-all').innerText()
  const slug = linkText.substring(linkText.indexOf('club=') + 5)
  expect(slug.length).toBeGreaterThan(5)

  // Nieuwe coach meldt zich aan via de uitnodigingslink, in een apart browser-venster.
  const newCoachCtx = await browser.newContext()
  const newCoachPage = await newCoachCtx.newPage()
  const pendingEmail = `esther-club-${stamp}@voorbeeld.nl`
  await newCoachPage.goto(`/registreren?club=${slug}`)
  await newCoachPage.getByRole('button', { name: 'Ik ben coach' }).click()
  await newCoachPage.getByLabel('Volledige naam').fill('Esther Visser')
  await newCoachPage.getByLabel('E-mail').fill(pendingEmail)
  await newCoachPage.getByLabel('Wachtwoord').fill('wachtwoord123')
  await newCoachPage.getByLabel('Club').fill('Negeerd, komt uit de link')
  await newCoachPage.getByText('Ik ga akkoord met de privacyverklaring').click()
  await newCoachPage.getByRole('button', { name: 'Account aanmaken' }).click()

  await newCoachPage.waitForURL('**/onboarding/goedkeuring-club')
  await newCoachPage.getByText(`Club gekozen: ${clubName}`).waitFor()
  await newCoachPage.getByText('Wacht', { exact: true }).waitFor()
  await shot(newCoachPage, '8.27-wachten-op-goedkeuring-club')

  const pendingId = (await (await newCoachPage.request.get('/api/auth/me')).json()).user.id
  await newCoachCtx.close()

  // Nog niet vindbaar voor een atleet.
  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: `sanne-club-${stamp}@voorbeeld.nl`, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/auth/login', { data: { email: `sanne-club-${stamp}@voorbeeld.nl`, password: 'wachtwoord123' } })
  const searchBefore = await (await athleteCtx.get('/api/coaches/search?q=Esther')).json()
  expect(searchBefore.coaches.find((c: { id: number }) => c.id === pendingId)).toBeUndefined()

  // Beheerder keurt goed.
  await page.reload()
  await page.getByText('Esther Visser').waitFor()
  await page.getByRole('button', { name: 'Goedkeuren' }).click()
  await expect(page.getByRole('button', { name: 'Goedkeuren' })).toHaveCount(0)

  const searchAfter = await (await athleteCtx.get('/api/coaches/search?q=Esther')).json()
  expect(searchAfter.coaches.find((c: { id: number }) => c.id === pendingId)).toBeTruthy()
})

// Vrije toevoeging bovenop 8.28 (geen eigen Figma-node): "Gesprek melden" (melden/blokkeren)
// sloeg al wel écht een melding op, maar had nergens een leesbare inbox voor de
// clubbeheerder — zie ClubControllerTest.php voor de backend-dekking.
test('clubbeheerder ziet een "Gesprek melden"-melding en kan deze afhandelen', async ({ page }) => {
  const stamp = Date.now()
  const adminEmail = `mark-meldingen-${stamp}@voorbeeld.nl`
  const athleteEmail = `sanne-meldingen-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: adminEmail, password: 'wachtwoord123', is_coach: true, club_name: `Meldingen Test ${stamp}` },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(adminEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')
  const adminId = (await (await page.request.get('/api/auth/me')).json()).user.id

  await page.goto('/profiel')
  await page.getByRole('button', { name: 'Clubbeheer' }).click()
  await page.getByRole('button', { name: /Beheerder worden van/ }).click()
  await page.getByText('Coaches goedkeuren').waitFor()
  await page.getByText('Geen openstaande meldingen.').waitFor()

  const athleteCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  await athleteCtx.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await athleteCtx.post('/api/auth/login', { data: { email: athleteEmail, password: 'wachtwoord123' } })
  // chats/with vereist sinds de security-fix (ChatController::withUser()) een geaccepteerde
  // koppeling — anders was dit een ongevraagd gesprek met de clubbeheerder.
  await athleteCtx.post('/api/links/request', { data: { coach_id: adminId } })
  const linkRequests = await (await page.request.get('/api/links/requests')).json()
  await page.request.post(`/api/links/${linkRequests.requests[0].id}/accept`, {})
  const chatRes = await athleteCtx.get(`/api/chats/with/${adminId}`)
  const { chatId } = await chatRes.json()
  await athleteCtx.post(`/api/chats/${chatId}/report`)

  await page.reload()
  await page.getByText('Meldingen (1)').waitFor()
  await page.getByText('Sanne de Vries meldde Mark Koster').waitFor()
  await shot(page, '8.28-clubbeheer-meldingen')

  await page.getByRole('button', { name: 'Afgehandeld' }).click()
  await expect(page.getByText('Geen openstaande meldingen.')).toBeVisible()
})
