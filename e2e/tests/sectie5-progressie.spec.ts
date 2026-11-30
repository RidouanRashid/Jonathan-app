import { test, expect, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('atleet: progressie (lopen/kracht) en mijn PR\'s', async ({ page }) => {
  const stamp = Date.now()
  const email = `sanne-${stamp}@voorbeeld.nl`
  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.request.post('/api/prs', { data: { exercise_name: '400m', value: '55,40', category: 'lopen' } })
  await page.request.post('/api/prs', { data: { exercise_name: 'Back squat', value: '100 kg', category: 'kracht', is_estimated: false } })

  await page.goto('/progressie')
  await page.getByText('Persoonlijke records').waitFor()
  await expect(page.getByText('55,40')).toBeVisible()
  await shot(page, '5.10-progressie')

  await page.getByRole('button', { name: 'Kracht' }).click()
  await page.getByText('Rekenhulp').waitFor()
  await expect(page.getByText('85% → 85 kg')).toBeVisible()
  await shot(page, '5.11-progressie-kracht')

  await page.goto('/prs')
  await page.getByText('LOPEN').waitFor()
  await expect(page.getByText('400m', { exact: true })).toBeVisible()
  await expect(page.getByText('Back squat', { exact: true })).toBeVisible()
  await shot(page, '5.12-mijn-prs')
})
