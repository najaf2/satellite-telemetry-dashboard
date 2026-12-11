import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { deleteTelemetry, listTelemetry } from '../src/api'
import type { Telemetry } from '../src/types'

// fake API so the backend doesn't need to run
vi.mock('../src/api', () => ({
  listTelemetry: vi.fn(),
  createTelemetry: vi.fn(),
  deleteTelemetry: vi.fn(),
}))

const entry: Telemetry = {
  id: 1,
  satelliteId: 'SAT-001',
  timestamp: '2025-01-01T12:00:00Z',
  altitude: 550,
  velocity: 7.6,
  status: 'critical',
}

function mockPage(total: number) {
  vi.mocked(listTelemetry).mockResolvedValue({ items: [entry], total })
}

// satellite ID searches sent so far, e.g. ["SAT-002"]
function satelliteSearches() {
  const queries = vi.mocked(listTelemetry).mock.calls.map(([query]) => query)
  return queries.map((query) => query.satelliteId).filter((search) => search !== '')
}

beforeEach(() => {
  vi.clearAllMocks()
  mockPage(1)
})

describe('App', () => {
  it('shows telemetry from the API in the table', async () => {
    render(<App />)

    expect(await screen.findByText('SAT-001')).toBeInTheDocument()
    expect(screen.getByText('critical')).toBeInTheDocument()
    expect(screen.getByText('1 entry')).toBeInTheDocument()
  })

  it('shows an error with a retry button when the backend is unreachable', async () => {
    vi.mocked(listTelemetry).mockRejectedValue(new Error("Can't reach the server"))

    render(<App />)

    expect(await screen.findByText("Can't reach the server")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(screen.queryByText(/Starting the server/)).not.toBeInTheDocument()
  })

  it('shows a spinner while the first request is still waiting, e.g. a sleeping server', async () => {
    vi.mocked(listTelemetry).mockReturnValue(new Promise(() => {}))

    render(<App />)

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(screen.getByText(/Starting the server/)).toBeInTheDocument()
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('searches once for a typed satellite ID, after typing pauses', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('SAT-001')

    await user.type(screen.getByLabelText('Satellite ID'), 'SAT-002')

    // one search, not one per keystroke
    await waitFor(() => {
      expect(satelliteSearches()).toEqual(['SAT-002'])
    })
    expect(listTelemetry).toHaveBeenLastCalledWith(
      expect.objectContaining({ satelliteId: 'SAT-002', offset: 0 }),
      expect.any(AbortSignal),
    )
  })

  it('clears the satellite ID box and its filter', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('SAT-001')
    const input = screen.getByLabelText('Satellite ID')

    await user.type(input, 'sat')
    await waitFor(() => {
      expect(satelliteSearches()).toEqual(['sat'])
    })
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(input).toHaveValue('')
    await waitFor(() => {
      expect(listTelemetry).toHaveBeenLastCalledWith(
        expect.objectContaining({ satelliteId: '' }),
        expect.any(AbortSignal),
      )
    })
  })

  it('asks the API for the right page and sort order', async () => {
    mockPage(50)
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('SAT-001')

    await user.click(screen.getByRole('button', { name: 'Go to next page' }))
    await waitFor(() => {
      expect(listTelemetry).toHaveBeenLastCalledWith(
        expect.objectContaining({ offset: 10 }),
        expect.any(AbortSignal),
      )
    })

    // sorting resets to page 1
    await user.click(screen.getByRole('button', { name: 'Altitude (km)' }))
    await waitFor(() => {
      expect(listTelemetry).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortBy: 'altitude', order: 'desc', offset: 0 }),
        expect.any(AbortSignal),
      )
    })
  })

  it('asks for confirmation before deleting', async () => {
    vi.mocked(deleteTelemetry).mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('SAT-001')

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('dialog')
    expect(deleteTelemetry).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(deleteTelemetry).toHaveBeenCalledWith(1)
    expect(await screen.findByText('Entry deleted')).toBeInTheDocument()
  })
})
