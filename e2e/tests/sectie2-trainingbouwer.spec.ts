import { test, type Page } from '@playwright/test'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

test('coach: sjabloon kiezen, training bouwen, concept opslaan', async ({ page }) => {
  const email = `mark-${Date.now()}@voorbeeld.nl`
  await page.goto('/inloggen')
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep', discipline: 'Sprint' } })
  const { id: groupId } = await groupRes.json()

  await page.goto('/planning/sjabloon-kiezen', { state: undefined })
  // navigate with state via UI instead: ga via Overzicht zodat de echte navigatie-state meegaat
  await page.goto('/overzicht')
  await page.getByRole('button', { name: '+ Training' }).click()
  await page.waitForURL('**/planning/sjabloon-kiezen')
  await shot(page, '2.5-sjabloon-kiezen')

  await page.getByText('Leeg beginnen').click()
  await page.waitForURL(/\/training\/\d+\/bewerken/)
  await page.getByText('Training maken').waitFor()
  await page.getByText('+ Blok toevoegen').waitFor()
  await shot(page, '2.6-training-maken')

  await page.getByRole('button', { name: '+ Blok toevoegen' }).click()
  await page.getByText('Kracht', { exact: true }).click()
  await shot(page, '2.7-blok-toevoegen')
  await page.getByRole('button', { name: 'Oefening toevoegen' }).click()

  await page.getByLabel('Oefening').fill('Back squat')
  await page.getByLabel('Sets').fill('4')
  await page.getByLabel('Herhalingen').fill('3')
  await page.getByLabel('Waarde').fill('85')
  await page.getByLabel('Rust').fill('2:00')
  await shot(page, '2.8-oefening-bewerken')
  await page.getByRole('button', { name: 'Opslaan', exact: true }).click()
  await page.getByText('Back squat').waitFor()

  await page.getByText('+ Oefening toevoegen').click()
  await page.getByLabel('Oefening').fill('Hang clean')
  await page.getByRole('button', { name: 'Per serie' }).click()
  await shot(page, '2.9-oefening-per-serie')
  await page.getByRole('button', { name: '+ Serie toevoegen' }).click()
  await page.getByRole('button', { name: 'Opslaan', exact: true }).click()
  await page.getByText('Hang clean', { exact: false }).first().waitFor()

  await page.getByRole('button', { name: 'Concept' }).click()
  await page.waitForURL('**/planning')
  await page.getByText('Concept').waitFor()

  void groupId
})

test('coach: training afgelasten en aanpassen voor één atleet', async ({ page, request }) => {
  const email = `mark2-${Date.now()}@voorbeeld.nl`
  await page.goto('/inloggen')
  await page.request.post('/api/auth/register', {
    data: { name: 'Mark Koster', email, password: 'wachtwoord123', is_coach: true, club_name: 'AV Sprint' },
  })
  const groupRes = await page.request.post('/api/groups', { data: { name: 'Sprintgroep' } })
  const { id: groupId } = await groupRes.json()
  const linkRes = await page.request.get(`/api/groups/${groupId}/join-link`)
  const { code } = await linkRes.json()

  await request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email: `sanne-${Date.now()}@voorbeeld.nl`, password: 'wachtwoord123', is_athlete: true },
  })
  await request.post('/api/groups/join', { data: { code } })
  const { user: athleteUser } = await (await request.get('/api/auth/me')).json()

  const today = new Date()
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const trainingRes = await page.request.post('/api/trainings', {
    data: { title: 'Kracht · explosief', date: dateStr, time: '18:00', group_id: groupId },
  })
  const { id: trainingId } = await trainingRes.json()
  const blockRes = await page.request.post(`/api/trainings/${trainingId}/blocks`, { data: { title: 'Kracht', block_type: 'kracht' } })
  const { id: blockId } = await blockRes.json()
  await page.request.post(`/api/blocks/${blockId}/exercises`, {
    data: { name: 'Box jumps', series_mode: 'gelijk', sets: 3, reps: '5', intensity_type: 'time', intensity_value: 'Explosief', rest: '2:00' },
  })
  await page.request.post(`/api/trainings/${trainingId}/publish`, { data: { group_id: groupId } })

  await page.goto(`/training/${trainingId}/aanpassen/${athleteUser.id}`)
  await page.getByText('Box jumps').waitFor()
  await page.getByText('Box jumps').click()
  await page.getByRole('button', { name: 'Overgeslagen' }).click()
  await page.getByText('Overgeslagen', { exact: true }).waitFor()
  await shot(page, '2.17-aanpassen-voor-een-atleet')

  await page.goto(`/training/${trainingId}/bewerken`)
  await page.getByText('Training afgelasten of verplaatsen').click()
  await shot(page, '2.16-afgelasten-of-verplaatsen')
  await page.getByRole('button', { name: 'Afgelasten en melden' }).click()
  await page.waitForURL('**/planning')
})
