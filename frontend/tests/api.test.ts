import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTelemetry, deleteTelemetry, listTelemetry } from '../src/api'
import { DEFAULT_QUERY } from '../src/useTelemetry'

// pass an Error to fake a network failure
function mockFetch(result: Response | Error) {
  const fakeFetch = vi.fn(async () => {
    if (result instanceof Error) {
      throw result
    }

    return result
  })

  vi.stubGlobal('fetch', fakeFetch)
  return fakeFetch
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('api', () => {
  it('only puts filters that are set into the URL', async () => {
    const fakeFetch = mockFetch(Response.json([], { headers: { 'X-Total-Count': '0' } }))

    await listTelemetry({ ...DEFAULT_QUERY, status: 'critical' })

    const url = 'http://localhost:8000/telemetry'
    const params = 'status=critical&sortBy=timestamp&order=desc&limit=10&offset=0'
    expect(fakeFetch).toHaveBeenCalledWith(`${url}?${params}`, expect.anything())
  })

  it('reads the rows from the body and the total from the X-Total-Count header', async () => {
    const rows = [{ id: 1 }, { id: 2 }]
    mockFetch(Response.json(rows, { headers: { 'X-Total-Count': '42' } }))

    const page = await listTelemetry(DEFAULT_QUERY)

    expect(page.items).toHaveLength(2)
    expect(page.total).toBe(42)
  })

  it('explains when the backend is unreachable', async () => {
    mockFetch(new TypeError('Failed to fetch'))

    await expect(deleteTelemetry(1)).rejects.toThrow("Can't reach the server")
  })

  it('shows the message from a 404', async () => {
    mockFetch(Response.json({ detail: 'Telemetry entry not found' }, { status: 404 }))

    await expect(deleteTelemetry(1)).rejects.toThrow('Telemetry entry not found')
  })

  it('turns 422 validation errors into one readable sentence', async () => {
    const detail = [{ loc: ['body', 'altitude'], msg: 'Input should be greater than 0' }]
    mockFetch(Response.json({ detail }, { status: 422 }))

    const request = createTelemetry({
      satelliteId: 'SAT-001',
      timestamp: '2025-01-01T12:00:00Z',
      altitude: -1,
      velocity: 7,
      status: 'healthy',
    })

    await expect(request).rejects.toThrow('altitude: Input should be greater than 0')
  })
})
