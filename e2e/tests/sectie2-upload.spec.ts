import { test, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach: schema uploaden via tekst plakken, controleren en toewijzen', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`
  await page.goto('/inloggen')
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })

  await page.goto('/upload')
  await shot(page, '2.10-uploaden-bron-kiezen')

  await page.getByText('Tekst plakken').click()
  await page.locator('textarea').fill('300m 4x 42-43s 5:00\nEven rustig uitlopen zonder cijfers')
  await page.getByRole('button', { name: 'Verwerken' }).click()

  await page.waitForURL(/\/upload\/\d+\/verwerken/)
  await shot(page, '2.11-uploaden-verwerken')

  await page.waitForURL(/\/upload\/\d+\/controleren/, { timeout: 5000 })
  await page.getByText('1 controleren').waitFor()
  await shot(page, '2.12-uploaden-controleren')

  // De onzekere regel openen en aanvullen.
  await page.getByText('Onbekende datum').last().click()
  await page.getByPlaceholder('Volume').fill('2x')
  await page.getByPlaceholder('Doel').fill('Rustig')
  await page.getByPlaceholder('Rust').fill('0:00')
  await page.getByRole('button', { name: 'Opslaan', exact: true }).click()
  await page.getByText('2 klaar').waitFor()

  // "Tekst plakken" levert nooit een datum op (ScheduleRowParser kent geen date/time-veld)
  // — zonder de datum hier in te vullen slaat assign() beide rijen stilzwijgend over en
  // worden er 0 trainingen aangemaakt, ook al meldt de API succes. Regressietest voor die
  // eerder gevonden, nu gefixte bug.
  await page.getByLabel('Datum').fill('2026-12-10')
  await page.getByRole('button', { name: 'Datum opslaan' }).click()
  await page.getByText('2026-12-10').waitFor()

  await page.getByRole('button', { name: 'Verder naar toewijzen' }).click()
  await page.waitForURL(/\/upload\/\d+\/toewijzen/)
  await page.getByText('Sprintgroep').waitFor()
  await shot(page, '2.13-toewijzen-en-publiceren')

  await page.getByRole('button', { name: 'Publiceren' }).click()
  await page.getByText('1 trainingen aangemaakt.').waitFor()
  await page.waitForURL('**/planning')

  await page.goto('/upload/beheren')
  await page.getByText('Toegewezen').waitFor()
  await shot(page, '2.14-upload-beheren')
})
