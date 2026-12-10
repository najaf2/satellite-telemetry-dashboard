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

beforeEach(() => {
  vi.clearAllMocks()
  mockPage(1)
})

// TODO: test adding an entry
describe('App', () => {
  it('renders rows from the api', async () => {
    render(<App />)

    expect(await screen.findByText('SAT-001')).toBeInTheDocument()
    expect(screen.getByText('critical')).toBeInTheDocument()
    expect(screen.getByText('1 entry')).toBeInTheDocument()
  })

  it('shows an error when the backend is down', async () => {
    vi.mocked(listTelemetry).mockRejectedValue(new Error("Can't reach the server"))

    render(<App />)

    expect(await screen.findByText("Can't reach the server")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('paging + sorting', async () => {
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

  it('confirms before deleting', async () => {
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
