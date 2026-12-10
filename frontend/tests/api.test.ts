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
  it('leaves out empty filters', async () => {
    const fakeFetch = mockFetch(Response.json({ items: [], total: 0 }))

    await listTelemetry({ ...DEFAULT_QUERY, status: 'critical' })

    const url = 'http://localhost:8000/telemetry'
    const params = 'status=critical&sortBy=timestamp&order=desc&limit=10&offset=0'
    expect(fakeFetch).toHaveBeenCalledWith(`${url}?${params}`, expect.anything())
  })

  it('backend unreachable', async () => {
    mockFetch(new TypeError('Failed to fetch'))

    await expect(deleteTelemetry(1)).rejects.toThrow("Can't reach the server")
  })

  it('404', async () => {
    mockFetch(Response.json({ detail: 'Telemetry entry not found' }, { status: 404 }))

    await expect(deleteTelemetry(1)).rejects.toThrow('Telemetry entry not found')
  })

  it('422 validation errors', async () => {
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
