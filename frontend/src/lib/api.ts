const BASE = '/api'

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    // Alle data hier is dynamisch (eigen afrondingen, chats, planning, …) — nooit uit de
    // browser-HTTP-cache serveren, anders kan een scherm na een update tijdelijk oude
    // gegevens tonen totdat de cache zelf verloopt.
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new ApiError(body?.error ?? `API-fout (${response.status})`, response.status)
  }

  return response.json() as Promise<T>
}
