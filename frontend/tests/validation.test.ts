import { describe, expect, it } from 'vitest'
import { toNewTelemetry, validateForm, type FormValues } from '../src/validation'

const valid: FormValues = {
  satelliteId: 'SAT-001',
  timestamp: '2025-01-01T12:00:00',
  altitude: '550',
  velocity: '7.6',
  status: 'healthy',
}

describe('validateForm', () => {
  it('accepts valid values', () => {
    expect(validateForm(valid)).toEqual({})
  })

  it.each([
    ['satelliteId', '   '],
    ['satelliteId', 'X'.repeat(51)],
    ['timestamp', ''],
    ['timestamp', 'not a date'],
    ['altitude', ''],
    ['altitude', '0'],
    ['altitude', '-5'],
    ['altitude', 'abc'],
    ['velocity', '-1'],
    ['velocity', 'Infinity'],
  ])('rejects %s = "%s"', (field, value) => {
    const errors = validateForm({ ...valid, [field]: value })
    expect(errors).toHaveProperty(field)
  })
})

describe('toNewTelemetry', () => {
  it('converts the typed text into what the API expects', () => {
    const entry = toNewTelemetry({ ...valid, satelliteId: ' SAT-001 ' })

    expect(entry).toEqual({
      satelliteId: 'SAT-001',
      timestamp: new Date('2025-01-01T12:00:00').toISOString(), // local time, sent as UTC
      altitude: 550,
      velocity: 7.6,
      status: 'healthy',
    })
  })
})
