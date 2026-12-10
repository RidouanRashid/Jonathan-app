import { test, expect, request, type Page } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 2.18 "Oefening kiezen" (node 251:2787) + 8.30 (node 253:3039, zelfde dialoog, zie
// ExerciseDialog.tsx) — zoeken/filteren in de "Standaard" (code-constante
// StandardExerciseLibrary) + "Club" (DB-tabel exercise_library, gescoped op
// coach_profiles.club_name) bibliotheek, en een nieuwe club-oefening toevoegen.
test('coach: oefeningenbibliotheek zoeken, filteren en een club-oefening toevoegen', async ({ page }) => {
  const stamp = Date.now()
  const coachEmail = `mark-bib-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: `AV Sprint ${stamp}` },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.goto('/training/nieuw')
  await page.getByRole('button', { name: '+ Blok toevoegen' }).click()
  await page.getByRole('button', { name: 'Oefening toevoegen', exact: true }).click()

  // ExerciseDialog opent automatisch na het aanmaken van het blok. Alles hieronder scopen op
  // de dialoog zelf (role="dialog", zowel mobiel als desktop, zie Dialog.tsx) — op desktop
  // staat de trainingseditor's eigen "Naam"-veld nog zichtbaar op de achtergrond en zou
  // anders botsen met het nieuwe-oefening-formulier se eigen "Naam"-veld.
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Kies uit de bibliotheek').click()
  await dialog.getByRole('heading', { name: 'Oefening kiezen' }).waitFor()
  await shot(page, '2.18-oefening-kiezen')

  await dialog.getByLabel('Zoeken').fill('BS')
  await expect(dialog.getByText('Ook gevonden als: BS, backsquat')).toBeVisible()
  await dialog.getByText('Back squat', { exact: true }).click()
  await expect(dialog.getByLabel('Oefening', { exact: true })).toHaveValue('Back squat')

  // Opnieuw openen, nu op categorie filteren.
  await dialog.getByText('Kies uit de bibliotheek').click()
  await dialog.getByRole('button', { name: 'Plyo' }).click()
  await expect(dialog.getByText('Box jumps')).toBeVisible()
  await expect(dialog.getByText('Back squat', { exact: true })).not.toBeVisible()

  // Een nieuwe club-oefening toevoegen — direct gekozen zodra 'ie is opgeslagen.
  await dialog.getByText('+ Nieuwe oefening voor de club').click()
  await dialog.getByLabel('Naam').fill('Bulgaarse split squat')
  await dialog.getByRole('button', { name: 'Kracht' }).last().click()
  await dialog.getByRole('button', { name: 'Toevoegen', exact: true }).click()
  await expect(dialog.getByLabel('Oefening', { exact: true })).toHaveValue('Bulgaarse split squat')

  // Een teamgenoot in dezelfde club ziet de nieuwe club-oefening terug.
  const teammateCtx = await request.newContext({ extraHTTPHeaders: { 'X-E2E-Test': '1' } })
  const teammateEmail = `jan-bib-${stamp}@voorbeeld.nl`
  await teammateCtx.post('/api/auth/register', {
    data: { name: 'Jan Bakker', email: teammateEmail, password: 'wachtwoord123', is_coach: true, club_name: `AV Sprint ${stamp}` },
  })
  const libRes = await teammateCtx.get('/api/exercise-library')
  const { exercises } = await libRes.json()
  const clubEntry = exercises.find((e: { scope: string; name: string }) => e.scope === 'club' && e.name === 'Bulgaarse split squat')
  expect(clubEntry).toBeTruthy()
  expect(clubEntry.addedByName).toBe('Mark Koster')
})

// 2.19 "Uploaden – niet herkend" (node 251:2848) / 8.31 (web, geen eigen node gevonden, zelfde
// state in UploadSourceDesktop.tsx se eigen zijpaneel): een PDF zonder leesbare tekst levert 0
// regels op — UploadController::create() faalt dan bewust vóór er een upload wordt
// aangemaakt (`not_recognized`), i.p.v. een lege "Controleren"-pagina te tonen.
test('coach: PDF zonder leesbare tekst toont "Dit konden we niet lezen"', async ({ page }, testInfo) => {
  const isDesktop = testInfo.project.name === 'laptop'
  const stamp = Date.now()
  const coachEmail = `mark-niet-herkend-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.goto('/upload')
  await page.setInputFiles('input[type="file"][accept=".pdf"]', path.join(__dirname, '..', 'fixtures', 'leeg-schema.pdf'))

  await page.getByRole('heading', { name: 'Dit konden we niet lezen' }).waitFor()
  await expect(page.getByText('De foto is te donker en het schema staat schuin.')).toBeVisible()
  await expect(page.getByText('Excel of PDF werkt het best')).toBeVisible()
  await shot(page, isDesktop ? '8.31-upload-niet-herkend' : '2.19-uploaden-niet-herkend')

  if (isDesktop) {
    // Geen apart "ander bestand"-knopje nodig: het sleepvlak + bestandskiezers blijven op
    // desktop altijd zichtbaar naast de foutmelding, dus gewoon opnieuw hetzelfde bestand
    // kiezen via dezelfde, nog zichtbare input.
    await page.setInputFiles('input[type="file"][accept=".pdf"]', path.join(__dirname, '..', 'fixtures', 'leeg-schema.pdf'))
  } else {
    await page.getByRole('button', { name: 'Ander bestand kiezen' }).click()
    await page.getByText('OF KIES EEN BRON').waitFor()
    await page.setInputFiles('input[type="file"][accept=".pdf"]', path.join(__dirname, '..', 'fixtures', 'leeg-schema.pdf'))
  }

  await page.getByRole('heading', { name: 'Dit konden we niet lezen' }).waitFor()
  await page.getByRole('button', { name: 'Zelf invullen' }).click()
  await page.waitForURL('**/training/nieuw')
})
