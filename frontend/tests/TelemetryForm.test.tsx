import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import TelemetryForm from '../src/components/TelemetryForm'

function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn()
  render(<TelemetryForm onSubmit={onSubmit} onClose={onClose} />)
  return { onSubmit, onClose, user: userEvent.setup() }
}

async function fillInValidEntry(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/satellite id/i), 'SAT-009')
  await user.type(screen.getByLabelText(/altitude/i), '400')
  await user.type(screen.getByLabelText(/velocity/i), '7.7')
}

describe('TelemetryForm', () => {
  it('shows errors and sends nothing when the form is invalid', async () => {
    const { onSubmit, user } = renderForm()

    await user.click(screen.getByRole('button', { name: 'Add entry' }))

    expect(screen.getByText('Satellite ID is required')).toBeInTheDocument()
    expect(screen.getAllByText('Must be a number greater than 0')).toHaveLength(2)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits valid values as numbers with a UTC timestamp, then closes', async () => {
    const { onSubmit, onClose, user } = renderForm()

    await fillInValidEntry(user)
    await user.click(screen.getByRole('button', { name: 'Add entry' }))

    expect(onSubmit).toHaveBeenCalledWith({
      satelliteId: 'SAT-009',
      timestamp: expect.stringMatching(/Z$/),
      altitude: 400,
      velocity: 7.7,
      status: 'healthy',
    })
    expect(onClose).toHaveBeenCalled()
  })

  it('closes without submitting when Cancel is clicked', async () => {
    const { onSubmit, onClose, user } = renderForm()

    await user.type(screen.getByLabelText(/satellite id/i), 'SAT-009')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('stays open and shows the error if the server rejects the entry', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Server said no'))
    const { onClose, user } = renderForm(onSubmit)

    await fillInValidEntry(user)
    await user.click(screen.getByRole('button', { name: 'Add entry' }))

    expect(await screen.findByText('Server said no')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })
})
