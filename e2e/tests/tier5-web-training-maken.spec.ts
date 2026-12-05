import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.10 "Training maken" (node 202:1680): laptop/web legt Training (velden + blokken) en
// Instellingen naast elkaar neer; oefeningen bewerken blijft in de al-bestaande (nu
// responsive) ExerciseDialog/AddBlockDialog. "Begin met" (sjabloon kiezen) is een eigen
// pagina op /planning/sjabloon-kiezen (TemplatePickerDesktop.tsx), net als op mobiel.
// Forceert het laptop-viewport en draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Training maken van sjabloon kiezen tot concept opslaan', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webtm-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  // 8.10 "Begin met" (TemplatePickerDesktop op /planning/sjabloon-kiezen)
  await page.getByRole('button', { name: '+ Training' }).click()
  await page.waitForURL('**/planning/sjabloon-kiezen')
  await page.getByRole('heading', { name: 'Nieuwe training' }).waitFor()
  await shot(page, '8.10-training-maken-begin-met-web')

  await page.getByText('Leeg beginnen').click()
  await page.waitForURL(/\/training\/(\d+)\/bewerken/)
  const trainingId = page.url().match(/\/training\/(\d+)\/bewerken/)?.[1]
  await page.getByRole('heading', { name: 'Training maken' }).waitFor()
  await shot(page, '8.10-training-maken-web')

  // Naam/datum/tijd/locatie bewerken — nieuwe editable velden, bestaande PUT-endpoint.
  const nameField = page.getByLabel('Naam')
  await nameField.fill('Tempo 300m + kracht')
  await nameField.blur()
  await page.getByLabel('Locatie').fill('Baan')
  await page.getByLabel('Locatie').blur()
  await expect.poll(async () => (await (await page.request.get(`/api/trainings/${trainingId}`)).json()).title).toBe('Tempo 300m + kracht')

  // + Blok toevoegen -> Oefening toevoegen (AddBlockDialog/ExerciseDialog, nu gecentreerd)
  await page.getByRole('button', { name: '+ Blok toevoegen' }).click()
  await page.getByRole('heading', { name: 'Blok toevoegen' }).waitFor()
  await shot(page, '8.10-blok-toevoegen-web')
  await page.getByText('Kracht', { exact: true }).click()
  await page.getByRole('button', { name: 'Oefening toevoegen' }).click()

  await page.getByLabel('Oefening').fill('Back squat')
  await page.getByLabel('Sets').fill('4')
  await page.getByLabel('Herhalingen').fill('3')
  await page.getByLabel('Waarde').fill('85')
  await page.getByLabel('Rust').fill('2:00')
  await shot(page, '8.10-oefening-bewerken-web')
  await page.getByRole('button', { name: 'Opslaan', exact: true }).click()
  await expect(page.locator(':visible', { hasText: 'Back squat' }).first()).toBeVisible()

  await page.getByRole('button', { name: 'Opslaan als concept' }).click()
  await page.waitForURL('**/planning')
})
