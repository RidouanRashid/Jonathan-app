import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// Alleen voor de testdatabase (coach-atleet-test) — zie CLAUDE.md: "Alleen hier mag testdata
// staan". Nodig omdat geen enkel bestaand endpoint toestaat om birth_date/parent_consent_at
// van een bestaand account rechtstreeks te zetten (OnboardingController::setAge is er niet
// voor gebouwd — die weigert parent_email juist te bewaren zodra iemand al 16+ is).
// execFileSync (geen shell, argumenten als array) i.p.v. execSync met een samengestelde
// stringopdracht, zodat er geen shell-interpretatie van de SQL-tekst kan plaatsvinden.
function sql(query: string): string {
  return execFileSync('C:/xampp/mysql/bin/mysql.exe', ['-uroot', 'coach-atleet-test', '-N', '-e', query]).toString().trim()
}

// 1.11 "Toestemming – onder 16" (node 247:2600) + 4.19/9.31 "Vandaag – wachten op ouder" +
// 1.15 "Je bent 16" (node 247:2812). Volledige levenscyclus van het ouder-toestemmingsstelsel
// dat al achter de schermen bestond (OnboardingController::setAge/sendParentConsentMail/
// confirmParentConsent) maar zonder deze schermen nooit bereikbaar of zichtbaar was.
test('atleet: registreert als minderjarige en ziet 1.11 i.p.v. 1.7', async ({ page }, testInfo) => {
  // De desktop-registratieflow begint bij /inloggen, niet /welkom, en kiest de rol via een
  // segment op het formulier zelf (zie RegisterDesktop.tsx) — die flow + 1.11 op desktop is
  // al gedekt door tier5-web-auth.spec.ts. Hier dus bewust alleen de mobiele route-flow.
  test.skip(testInfo.project.name !== 'mobiel', 'desktop-registratieflow + 1.11 al gedekt door tier5-web-auth.spec.ts')
  const stamp = Date.now()
  const email = `jong-${stamp}@voorbeeld.nl`

  await page.goto('/welkom')
  await page.getByText('Ik ben atleet').click()
  await page.getByLabel('Volledige naam').fill('Jong Atleet')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByText('Ik ga akkoord met de privacyverklaring').click()
  await page.getByRole('button', { name: 'Account aanmaken' }).click()

  await page.waitForURL('**/onboarding/leeftijd')
  await page.getByLabel('Geboortedatum').fill('2013-01-01')
  await page.getByLabel('E-mail van je ouder of verzorger').fill('ouder@voorbeeld.nl')
  await page.getByRole('button', { name: 'Volgende' }).click()

  await page.waitForURL('**/onboarding/toestemming-onder-16')
  await page.getByRole('heading', { name: 'Je ouder beslist' }).waitFor()
  await expect(page.getByText('ouder@voorbeeld.nl')).toBeVisible()
  await expect(page.getByText('Chatten met je coach')).toBeVisible()
  await shot(page, '1.11-toestemming-onder-16')

  await page.getByRole('button', { name: 'Mail opnieuw sturen' }).click()
  await page.getByText('Mail opnieuw verstuurd').waitFor()

  await page.getByRole('button', { name: 'Verder' }).click()
  await page.waitForURL('**/onboarding/meldingen')
})

test('atleet: /vandaag toont "wachten op ouder" tot de ouder toestemming geeft', async ({ page }) => {
  const stamp = Date.now()
  const athleteEmail = `jong2-${stamp}@voorbeeld.nl`
  const coachEmail = `coach-onder16-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  await page.request.post('/api/auth/logout')

  await page.request.post('/api/auth/register', {
    data: { name: 'Jong Atleet 2', email: athleteEmail, password: 'wachtwoord123', is_athlete: true },
  })
  await page.request.post('/api/onboarding/age', {
    data: { birth_date: '2013-01-01', parent_email: 'ouder2@voorbeeld.nl' },
  })

  const athleteId = Number(sql(`SELECT id FROM users WHERE email='${athleteEmail}'`))
  const coachId = Number(sql(`SELECT id FROM users WHERE email='${coachEmail}'`))
  sql(`INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at) VALUES (${coachId}, ${athleteId}, 'accepted', 'athlete', NOW())`)
  const today = new Date().toISOString().slice(0, 10)
  sql(`INSERT INTO trainings (created_by_coach_id, title, training_date, training_time, status) VALUES (${coachId}, 'Tempo 300m', '${today}', '17:30', 'gepubliceerd')`)
  const trainingId = sql(`SELECT id FROM trainings WHERE created_by_coach_id=${coachId} AND training_date='${today}'`)
  sql(`INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (${trainingId}, ${athleteId}, 'individual')`)

  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(athleteEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.getByText('Je ouder heeft nog niet gereageerd').waitFor()
  await expect(page.getByText('Tempo 300m').first()).toBeVisible()
  await expect(page.getByText('Klacht of ziekmelding')).toBeVisible()
  await shot(page, '4.19-vandaag-wachten-op-ouder')

  const token = sql(`SELECT token FROM verification_tokens WHERE user_id=${athleteId} AND type='parent_consent' ORDER BY id DESC LIMIT 1`)
  const confirmRes = await page.request.post('/api/onboarding/consent/parent', { data: { token } })
  expect(confirmRes.ok()).toBe(true)

  await page.reload()
  await expect(page.getByText('Je ouder heeft nog niet gereageerd')).not.toBeVisible()
  await expect(page.getByText('Tempo 300m').first()).toBeVisible()

  void groupRes
})

test('atleet: ziet "Je bent 16" eenmalig nadat de ouder-toestemming al gold', async ({ page }) => {
  const stamp = Date.now()
  const email = `net16-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Net 16 Atleet', email, password: 'wachtwoord123', is_athlete: true },
  })
  const userId = sql(`SELECT id FROM users WHERE email='${email}'`)
  // Simuleert "net 16 geworden, ouder gaf destijds toestemming" — geen bestaand endpoint
  // staat toe om birth_date/parent_consent_at zo te zetten voor een reeds ingelogd account.
  sql(`UPDATE users SET birth_date = DATE_SUB(CURDATE(), INTERVAL 16 YEAR) - INTERVAL 1 DAY, parent_email='ouder3@voorbeeld.nl', parent_consent_at = DATE_SUB(NOW(), INTERVAL 1 YEAR) WHERE id=${userId}`)

  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.getByRole('heading', { name: 'Je bent 16' }).waitFor()
  await expect(page.getByText('Vanaf nu beslis je zelf over je gezondheidsgegevens.', { exact: false })).toBeVisible()
  await shot(page, '1.15-je-bent-16')

  await page.getByRole('button', { name: 'Zo houden' }).click()
  await expect(page.getByRole('heading', { name: 'Je bent 16' })).not.toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Je bent 16' })).not.toBeVisible()
})
