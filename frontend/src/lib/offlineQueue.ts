import { apiFetch } from './api'

// 4.13/5.17 "zonder internet": een afronding die geen netwerk kan bereiken wordt lokaal
// bewaard en pas verstuurd zodra de browser weer online is — niet via Workbox Background
// Sync (die herhaalt alleen een losse fetch, zonder de athlete iets terug te kunnen tonen),
// maar als een expliciete, zichtbare wachtrij zodat 5.17 een "Wacht op internet"-status kan
// laten zien.
const STORAGE_KEY = 'coach-atleet:pending-completions'

export interface PendingCompletion {
  localId: string
  trainingId: number
  trainingTitle: string
  statusLabel: string
  perceivedEffort: number | null
  coachName: string | null
  payload: Record<string, unknown>
  complaints: Array<Record<string, unknown>>
}

function readAll(): PendingCompletion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as PendingCompletion[]) : []
  } catch {
    return []
  }
}

function writeAll(items: PendingCompletion[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export function queueCompletion(entry: Omit<PendingCompletion, 'localId'>): PendingCompletion {
  const item: PendingCompletion = { ...entry, localId: `${Date.now()}-${Math.random().toString(36).slice(2)}` }
  writeAll([...readAll(), item])
  return item
}

export function getPendingCompletions(): PendingCompletion[] {
  return readAll()
}

export function hasPendingCompletion(trainingId: number): boolean {
  return readAll().some((p) => p.trainingId === trainingId)
}

// Een echte netwerkstoring (geen verbinding) gooit een `TypeError` uit `fetch()` zelf —
// een API-foutmelding (4xx/5xx, wél verbinding) komt als `ApiError` terug en moet niet
// stilletjes in de wachtrij verdwijnen.
export function isNetworkFailure(error: unknown): boolean {
  return error instanceof TypeError
}

let syncing = false

export async function trySyncPendingCompletions(): Promise<void> {
  if (syncing || !navigator.onLine) return
  syncing = true
  try {
    let pending = readAll()
    for (const item of pending) {
      try {
        await apiFetch('/completions', { method: 'POST', body: JSON.stringify(item.payload) })
        for (const complaint of item.complaints) {
          await apiFetch('/complaints', { method: 'POST', body: JSON.stringify(complaint) })
        }
        pending = pending.filter((p) => p.localId !== item.localId)
        writeAll(pending)
      } catch (error) {
        if (isNetworkFailure(error)) return // nog steeds offline, probeer de rest later opnieuw
        // Een API-fout (bv. al afgerond) mag de wachtrij niet blijvend blokkeren.
        pending = pending.filter((p) => p.localId !== item.localId)
        writeAll(pending)
      }
    }
  } finally {
    syncing = false
  }
}

export function initOfflineSync(): () => void {
  const onOnline = () => void trySyncPendingCompletions()
  window.addEventListener('online', onOnline)
  void trySyncPendingCompletions()
  return () => window.removeEventListener('online', onOnline)
}
