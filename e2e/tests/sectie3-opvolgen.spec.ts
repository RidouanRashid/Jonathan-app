import { test, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach: afrondingen, klachten, presentie, chat, atleten, groep, profiel', async ({ page, request }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`

  await page.goto('/inloggen')
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })

  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep', discipline: 'Sprint' } })
  const { id: groupId } = await groupRes.json()

  // Een atleet laten koppelen via de instant-accept groepslink (3.12-mechanisme). De
  // losse `request`-fixture (niet `page.request`) heeft een eigen cookiejar, dus dit is
  // een onafhankelijke "gebruiker" die niets deelt met de coach-browsercontext.
  const linkRes = await page.request.get(`/api/groups/${groupId}/join-link`)
  const { code } = await linkRes.json()

  const athleteEmail = `sanne-${Date.now()}@voorbeeld.nl`
  await request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: athleteEmail, password: 'wachtwoord123', is_athlete: true },
  })
  await request.post('/api/groups/join', { data: { code } })

  const athleteMe = await request.get('/api/auth/me')
  const { user: athleteUser } = await athleteMe.json()

  await page.goto('/atleten')
  await page.getByText('Sprintgroep').waitFor()
  await shot(page, '3.7-atleten')

  await page.getByText('Sanne de Vries').click()
  // AtletenDesktop.tsx (8.23, laptop/web) toont het atleetprofiel als paneel binnen
  // dezelfde /atleten-pagina i.p.v. te navigeren naar /atleet/:id zoals mobiel doet.
  const isDesktopViewport = (page.viewportSize()?.width ?? 0) >= 1024
  if (isDesktopViewport) {
    await page.getByText('Laatste trainingen').waitFor()
  } else {
    await page.waitForURL(/\/atleet\//)
  }
  await shot(page, '3.8-atleetprofiel')

  await page.goto('/afrondingen')
  await page.getByRole('heading', { name: 'Afrondingen' }).waitFor()
  await shot(page, '3.1-afrondingen')

  await page.goto('/presentie')
  await page.getByText('Presentie', { exact: true }).waitFor()
  await shot(page, '3.4-presentie')

  await page.goto('/chats')
  await page.getByText('Chats').waitFor()
  await shot(page, '3.5-chats')

  const chatRes = await page.request.get(`/api/chats/with/${athleteUser.id}`)
  const { chatId } = await chatRes.json()
  await page.goto(`/chat/${chatId}`)
  await page.locator('input[placeholder="Typ een bericht…"]').fill('Hoe ging de training?')
  await page.getByRole('button', { name: 'Versturen' }).click()
  await page.getByText('Hoe ging de training?').waitFor()
  await shot(page, '3.6-chat-met-atleet')

  // GroupManageDesktop.tsx (8.24) combineert "Groep beheren" en "Atleten uitnodigen" op 1
  // pagina met andere letterlijke tekst dan de mobiele losse schermen (isDesktopViewport
  // hierboven al bepaald bij de /atleten-stap).
  await page.goto(`/groep/${groupId}/beheren`)
  await page.getByText(isDesktopViewport ? /Leden \(\d+\)/ : 'ATLETEN IN DEZE GROEP').waitFor()
  await shot(page, '3.10-groep-beheren')

  await page.goto(`/groep/${groupId}/uitnodigen`)
  await page.getByText(isDesktopViewport ? 'Laat atleten de code scannen' : 'Laat scannen op de baan').waitFor()
  await shot(page, '3.12-atleten-uitnodigen')

  await page.goto('/bericht-aan-groep')
  await page.getByText('SNEL KIEZEN').waitFor()
  await shot(page, '3.13-bericht-aan-groep')

  await page.goto('/profiel')
  await page.getByText('SPECIALISATIES').waitFor()
  await shot(page, '3.11-profiel-coach')

  await page.goto('/privacy')
  await page.getByText('JOUW GEGEVENS').waitFor()
  await shot(page, '3.14-privacy-en-account')
})

test('coach: koppelverzoek accepteren', async ({ page, request }) => {
  const email = `mark2-${Date.now()}@voorbeeld.nl`
  await page.goto('/inloggen')
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const meRes = await page.request.get('/api/auth/me')
  const { user } = await meRes.json()
  const coachId = user.id

  const athleteEmail = `milan-${Date.now()}@voorbeeld.nl`
  await request.post('/api/auth/register', {
    data: { name: 'Milan Jansen', email: athleteEmail, password: 'wachtwoord123', is_athlete: true },
  })
  await request.post('/api/links/request', { data: { coach_id: coachId } })

  await page.goto('/koppelverzoeken')
  await page.getByText('Milan Jansen').waitFor()
  await shot(page, '3.9-koppelverzoeken')

  await page.getByRole('button', { name: 'Accepteren' }).click()
  await page.getByText('Geaccepteerd').waitFor()
})
