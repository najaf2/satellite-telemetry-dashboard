import type { NewTelemetry, Telemetry, TelemetryPage, TelemetryQuery } from './types'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function listTelemetry(
  query: TelemetryQuery,
  signal?: AbortSignal,
): Promise<TelemetryPage> {
  const params = new URLSearchParams()

  // skip unset ('') filters, an empty status= is a 422
  for (const [key, value] of Object.entries(query)) {
    const text = String(value).trim()

    if (text !== '') {
      params.set(key, text)
    }
  }

  const response = await request(`/telemetry?${params}`, { method: 'GET', signal })
  const items: Telemetry[] = await response.json()

  const total = Number(response.headers.get('X-Total-Count'))

  return { items, total }
}

export async function createTelemetry(entry: NewTelemetry): Promise<Telemetry> {
  const response = await request('/telemetry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  })

  return response.json()
}

export async function deleteTelemetry(id: number): Promise<void> {
  await request(`/telemetry/${id}`, { method: 'DELETE' })
}

// Errors thrown from here have messages that are safe to show in the UI.
async function request(path: string, options: RequestInit): Promise<Response> {
  let response: Response

  try {
    response = await fetch(`${API_URL}${path}`, options)
  } catch (error) {
    // aborted by us, not a real failure
    if (options.signal?.aborted) {
      throw error
    }

    throw new Error(`Can't reach the server at ${API_URL}. Is the backend running?`)
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  return response
}

// FastAPI sends { detail: "..." }, or for 422s a list like [{ loc: [...], msg: "..." }]
async function readErrorMessage(response: Response): Promise<string> {
  const body = await response.json().catch(() => null)
  const detail = body?.detail

  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    const problems = detail.map((problem) => `${problem.loc.at(-1)}: ${problem.msg}`)
    return problems.join('. ')
  }

  return `Request failed (${response.status} ${response.statusText})`
}
