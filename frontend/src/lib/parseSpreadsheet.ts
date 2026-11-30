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
      const get = (col: string | null) => {
        if (!col || record[col] === null || record[col] === undefined) return null
        const value = String(record[col]).trim()
        return value === '' ? null : value
      }

      rows.push({
        raw: Object.values(record).filter(Boolean).join(' · '),
        date: get(columns.date),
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
