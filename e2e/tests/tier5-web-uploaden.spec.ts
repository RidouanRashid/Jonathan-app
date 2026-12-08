import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// 8.14-8.17 "Uploaden" (nodes 202:2501, 202:2587, 202:2723, 202:2891): laptop/web legt de
// hele flow (bron kiezen -> controleren -> toewijzen -> beheren) als eigen pagina's neer op
// dezelfde routes als mobiel. De data komt rechtstreeks via POST /uploads met kant-en-klare
// rows (zoals parseSpreadsheetFile die client-side zou opleveren) i.p.v. een echt bestand
// door de browser te droppen — dat raakt een bestaande, losstaande bug (niet door deze
// retrofit veroorzaakt, apart gemeld): "Tekst plakken"/PDF/foto-uploads leveren nooit een
// datum op (ScheduleRowParser kent geen date/time-veld), waardoor assign() ze overslaat
// (parsed_date IS NOT NULL). (SheetJS' CSV-datumkolom-als-seriegetal-bug is inmiddels
// gefixt in parseSpreadsheetFile zelf, gedekt door een losse Vitest-test — zie
// frontend/src/lib/__tests__/parseSpreadsheet.test.ts.) Dit bestand test dus de
// 8.14-8.17-schermen zelf, niet de upstream parsers. Forceert het laptop-viewport en
// draait maar in 1 project.
test.use({ viewport: { width: 1600, height: 900 } })

test('coach: laptop/web Uploaden-flow van bestand kiezen tot beheren', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'viewport is geforceerd, geen apart mobiel-project nodig')
  const stamp = Date.now()
  const coachEmail = `mark-webu-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email: coachEmail, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(coachEmail)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/overzicht')

  await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })

  // 8.14 Uploaden — dropzone + rechterpaneel.
  await page.goto('/upload')
  await page.getByRole('heading', { name: 'Schema uploaden' }).waitFor()
  await expect(page.getByText('Sleep je bestand hierheen')).toBeVisible()
  await shot(page, '8.14-uploaden-web')

  const createRes = await page.request.post('/api/uploads', {
    data: {
      source_type: 'excel',
      filename: 'schema_dec.xlsx',
      rows: [
        { exercise: '300m', volume: '4x', intensity: '42-43s', rest: '5:00', date: '2026-12-09', time: '17:30' },
        { exercise: 'Uitlopen', volume: '1x', intensity: 'rustig', rest: null, date: '2026-12-09', time: '17:30' },
        { exercise: null, volume: null, intensity: null, rest: null, date: '2026-12-11', time: '18:00' },
      ],
    },
  })
  const { id: uploadId } = await createRes.json()

  // 8.15 Controleren
  await page.goto(`/upload/${uploadId}/controleren`)
  await page.getByRole('heading', { name: 'Controleren' }).waitFor()
  await expect(page.getByTestId('trainings-count')).toHaveText('2')
  await expect(page.getByTestId('review-count')).toHaveText('1')
  await shot(page, '8.15-controleren-web')

  await page.getByRole('button', { name: /Check/ }).click()
  await page.getByLabel(/Oefening\/doel/).fill('Duurloop')
  await page.getByPlaceholder('Volume').fill('1x')
  await page.getByPlaceholder('Doel').fill('rustig')
  await page.getByRole('button', { name: 'Opslaan' }).click()
  await expect(page.getByTestId('review-count')).toHaveText('0')

  // 8.16 Toewijzen & publiceren
  await page.getByRole('button', { name: 'Verder naar toewijzen' }).click()
  await page.waitForURL('**/upload/*/toewijzen')
  await page.getByRole('heading', { name: /Toewijzen/ }).waitFor()
  await page.getByRole('button', { name: /Sprintgroep ·/ }).waitFor()
  await shot(page, '8.16-toewijzen-web')

  await page.getByRole('button', { name: /Sprintgroep ·/ }).click()
  await page.getByRole('button', { name: 'Publiceren', exact: true }).click()
  await page.getByText('2 trainingen aangemaakt.').waitFor()
  await page.waitForURL('**/planning')

  // 8.17 Upload beheren
  await page.goto('/upload/beheren')
  await page.getByRole('heading', { name: 'Upload beheren' }).waitFor()
  await expect(page.locator(':visible', { hasText: 'schema_dec.xlsx' }).first()).toBeVisible()
  await expect(page.locator(':visible', { hasText: 'Sprintgroep (0 atleten)' }).first()).toBeVisible()
  await shot(page, '8.17-upload-beheren-web')
})
