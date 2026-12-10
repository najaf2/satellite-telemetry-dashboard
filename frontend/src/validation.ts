// Same rules as schemas.py, just so the form can show errors inline.
import type { NewTelemetry, Status } from './types'

export interface FormValues {
  satelliteId: string
  timestamp: string // from datetime-local, in local time
  altitude: string
  velocity: string
  status: Status
}

// {} when everything is valid
export interface FormErrors {
  satelliteId?: string
  timestamp?: string
  altitude?: string
  velocity?: string
}

export function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const satelliteId = values.satelliteId.trim()

  if (satelliteId === '') {
    errors.satelliteId = 'Satellite ID is required'
  } else if (satelliteId.length > 50) {
    errors.satelliteId = 'Use 50 characters or fewer'
  }

  if (Number.isNaN(Date.parse(values.timestamp))) {
    errors.timestamp = 'Enter a valid date and time'
  }

  if (!isPositiveNumber(values.altitude)) {
    errors.altitude = 'Must be a number greater than 0'
  }

  if (!isPositiveNumber(values.velocity)) {
    errors.velocity = 'Must be a number greater than 0'
  }

  return errors
}

function isPositiveNumber(text: string) {
  const number = Number(text)
  return text.trim() !== '' && Number.isFinite(number) && number > 0
}

export function toNewTelemetry(values: FormValues): NewTelemetry {
  return {
    satelliteId: values.satelliteId.trim(),
    timestamp: new Date(values.timestamp).toISOString(), // local -> UTC
    altitude: Number(values.altitude),
    velocity: Number(values.velocity),
    status: values.status,
  }
}
