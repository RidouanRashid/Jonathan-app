// @vitest-environment node
// jsdom's `File` heeft geen werkende `arrayBuffer()` (nodig door parseSpreadsheetFile) —
// de native Node-`File`/`Blob` (sinds Node 20) wel, vandaar deze losse omgeving.
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { parseSpreadsheetFile } from '../parseSpreadsheet'

function csvFile(content: string, name = 'schema.csv'): File {
  return new File([content], name, { type: 'text/csv' })
}

function xlsxFile(rows: unknown[][], name = 'schema.xlsx'): File {
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, 'Sheet1')
  const buffer = XLSX.write(workbook, { type: 'array' })
  return new File([buffer], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

describe('parseSpreadsheetFile', () => {
  it('leest een ISO-datumkolom uit een CSV als tekst, niet als Excel-seriegetal', async () => {
    const file = csvFile('Datum,Tijd,Oefening\n2026-12-09,17:30,300m\n')
    const rows = await parseSpreadsheetFile(file)
    expect(rows[0].date).toBe('2026-12-09')
    expect(rows[0].time).toBe('17:30')
  })

  it('leest een echte Excel-datumcel (geen CSV-sniffing) als tekst', async () => {
    const file = xlsxFile([
      ['Datum', 'Oefening'],
      [new Date(2026, 11, 9), '300m'],
    ])
    const rows = await parseSpreadsheetFile(file)
    expect(rows[0].date).toBe('2026-12-09')
  })

  it('zet het seriegetal ook correct om in de "raw"-previewtekst', async () => {
    const file = csvFile('Datum,Oefening\n2026-12-09,300m\n')
    const rows = await parseSpreadsheetFile(file)
    expect(rows[0].raw).toContain('2026-12-09')
    expect(rows[0].raw).not.toMatch(/46\d{3}/)
  })

  it('laat een niet-datumkolom met een getal (bv. rust in seconden) ongemoeid', async () => {
    const file = csvFile('Datum,Oefening,Rust\n2026-12-09,300m,300\n')
    const rows = await parseSpreadsheetFile(file)
    expect(rows[0].rest).toBe('300')
  })
})
