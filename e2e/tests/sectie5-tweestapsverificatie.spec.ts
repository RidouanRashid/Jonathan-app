import { test, expect, type Page } from '@playwright/test'
import { createHmac } from 'crypto'

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `../docs/figma-screenshots/actual/${name}.png` })
}

// Onafhankelijke TOTP-generator (RFC 6238) in TypeScript, om de echte authenticator-app na te
// bootsen — zelfde algoritme als api/src/Totp.php, zie TotpTest.php voor de PHP-kant.
function base32Decode(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = ''
  for (const char of input.toUpperCase()) {
    const index = alphabet.indexOf(char)
    if (index === -1) continue
    bits += index.toString(2).padStart(5, '0')
  }
  const bytes: number[] = []
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2))
  }
  return Buffer.from(bytes)
}

function totpCode(secret: string, timestamp = Date.now() / 1000): string {
  const counter = Math.floor(timestamp / 30)
  const counterBuf = Buffer.alloc(8)
  counterBuf.writeBigUInt64BE(BigInt(counter))
  const hmac = createHmac('sha1', base32Decode(secret)).update(counterBuf).digest()
  const offset = hmac[19] & 0x0f
  const part = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3]
  return String(part % 1_000_000).padStart(6, '0')
}

test('atleet: tweestapsverificatie instellen en bij volgende login op nieuw apparaat vereist', async ({ page, browser }) => {
  const stamp = Date.now()
  const email = `sanne-2fa-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.goto('/beveiliging')
  await page.getByText('Tweestapsverificatie').waitFor()
  await shot(page, '5.24-inloggen-beveiliging')

  await page.getByRole('button', { name: 'Instellen' }).click()
  await page.getByText('Voeg deze sleutel toe').waitFor()
  await shot(page, '3.16-tweestapsverificatie')

  const secret = await page.locator('p.break-all').innerText()
  await page.getByLabel('Code uit de app').fill(totpCode(secret))
  await page.getByRole('button', { name: 'Bevestigen' }).click()
  await page.getByText('Aan', { exact: true }).waitFor()

  // Nieuw apparaat simuleren: aparte browsercontext (geen device_token-cookie).
  const newDeviceCtx = await browser.newContext()
  const newDevicePage = await newDeviceCtx.newPage()
  await newDevicePage.goto('/inloggen')
  await newDevicePage.getByLabel('E-mail').fill(email)
  await newDevicePage.getByLabel('Wachtwoord').fill('wachtwoord123')
  await newDevicePage.getByRole('button', { name: 'Inloggen' }).click()
  await newDevicePage.getByText('Verificatiecode').waitFor()
  await shot(newDevicePage, '1.13-verificatiecode')

  await newDevicePage.getByLabel('Code').fill(totpCode(secret))
  await newDevicePage.getByRole('button', { name: 'Verifiëren' }).click()
  await newDevicePage.waitForURL('**/vandaag')
  await newDeviceCtx.close()
})

test('coach: na registratie verplicht naar Inloggen & beveiliging', async ({ page }) => {
  const stamp = Date.now()
  const email = `mark-2fa-${stamp}@voorbeeld.nl`

  await page.goto('/welkom')
  await page.getByText('Ik ben coach').click()
  await page.getByLabel('Volledige naam').fill('Mark Koster')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByLabel('Club').fill('AV Sprint')
  await page.getByText('Ik ga akkoord met de privacyverklaring').click()
  await page.getByRole('button', { name: 'Account aanmaken' }).click()

  await page.waitForURL('**/beveiliging')
  await page.getByText('Verplicht voor coaches').first().waitFor()
})

test('atleet: e-mailadres en wachtwoord wijzigen', async ({ page }) => {
  const stamp = Date.now()
  const email = `sanne-wijzig-${stamp}@voorbeeld.nl`
  const newEmail = `sanne-nieuw-${stamp}@voorbeeld.nl`

  await page.request.post('/api/auth/register', {
    data: { name: 'Sanne de Vries', email, password: 'wachtwoord123', birth_date: '2000-01-01', is_athlete: true },
  })
  await page.goto('/inloggen')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Wachtwoord').fill('wachtwoord123')
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await page.waitForURL('**/vandaag')

  await page.goto('/beveiliging')
  await page.getByLabel('Nieuw e-mailadres').fill(newEmail)
  await page.getByLabel('Huidig wachtwoord').first().fill('wachtwoord123')
  await page.getByRole('button', { name: 'Opslaan' }).first().click()
  await page.getByText('E-mailadres gewijzigd.').waitFor()

  const me = await (await page.request.get('/api/auth/me')).json()
  expect(me.user.email).toBe(newEmail)
})
