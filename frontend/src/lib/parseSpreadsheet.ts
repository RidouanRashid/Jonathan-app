import * as XLSX from 'xlsx'

export interface ParsedRow {
  raw: string
  exercise: string | null
  volume: string | null
  intensity: string | null
  rest: string | null
  date: string | null
  time: string | null
}

// Herkent de kolommen Datum/tijd, Oefening, Volume, Intensiteit (ook "Doel") en Rust,
// ongeacht volgorde of hoofdletters — zoals de opdracht beschrijft. SheetJS leest het
// bestand helemaal client-side; alleen de resulterende rijen gaan naar de API.
const COLUMN_ALIASES: Record<keyof Omit<ParsedRow, 'raw'>, string[]> = {
  date: ['datum', 'date'],
  time: ['tijd', 'time'],
  exercise: ['oefening', 'exercise'],
  volume: ['volume'],
  intensity: ['intensiteit', 'doel', 'intensity'],
  rest: ['rust', 'rest'],
}

function findColumn(headers: string[], aliases: string[]): string | null {
  const normalized = headers.map((h) => h.toLowerCase().trim())
  for (const alias of aliases) {
    const idx = normalized.indexOf(alias)
    if (idx !== -1) return headers[idx]
  }
  return null
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedRow[]> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const rows: ParsedRow[] = []

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null })
    if (json.length === 0) continue

    const headers = Object.keys(json[0])
    const columns = Object.fromEntries(
      (Object.keys(COLUMN_ALIASES) as Array<keyof typeof COLUMN_ALIASES>).map((key) => [key, findColumn(headers, COLUMN_ALIASES[key])]),
    ) as Record<keyof typeof COLUMN_ALIASES, string | null>

    for (const record of json) {
      // SheetJS herkent datum-achtige tekst (zowel uit een CSV als een echte Excel-kolom)
      // soms als een datum en geeft dan het Excel-seriegetal terug i.p.v. leesbare tekst
      // (bv. "2026-12-09" -> 46365). SSF.format zet zo'n getal om naar tekst met dezelfde
      // kalenderberekening die Excel zelf gebruikt, zonder er een Date-object (en dus een
      // tijdzone-afhankelijke conversie) aan te hangen.
      const toText = (value: unknown, isDateColumn: boolean): string | null => {
        if (value === null || value === undefined) return null
        if (isDateColumn && typeof value === 'number') return XLSX.SSF.format('yyyy-mm-dd', value)
        const text = String(value).trim()
        return text === '' ? null : text
      }

      const get = (col: string | null, isDateColumn = false) => (col ? toText(record[col], isDateColumn) : null)

      rows.push({
        raw: Object.entries(record)
          .map(([key, value]) => toText(value, key === columns.date))
          .filter((value) => value !== null)
          .join(' · '),
        date: get(columns.date, true),
        time: get(columns.time),
        exercise: get(columns.exercise),
        volume: get(columns.volume),
        intensity: get(columns.intensity),
        rest: get(columns.rest),
      })
    }
  }

  return rows
}
