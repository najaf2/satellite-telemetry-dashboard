import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material'
import { useState, type FormEvent } from 'react'
import { STATUSES, type NewTelemetry } from '../types'
import { toNewTelemetry, validateForm, type FormErrors, type FormValues } from '../validation'

interface Props {
  onSubmit: (entry: NewTelemetry) => Promise<void>
  onClose: () => void
}

// current local time as "YYYY-MM-DDTHH:mm" for datetime-local
function nowAsInputValue() {
  const now = new Date()

  // toISOString is UTC, shift so it reads as local
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())

  return now.toISOString().slice(0, 16)
}

// TODO: react-hook-form if this gets any bigger
export default function TelemetryForm({ onSubmit, onClose }: Props) {
  const [values, setValues] = useState<FormValues>({
    satelliteId: '',
    timestamp: nowAsInputValue(),
    altitude: '',
    velocity: '',
    status: 'healthy',
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const setValue = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const newErrors = validateForm(values)
    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      return
    }

    setSaving(true)
    setServerError(null)

    try {
      await onSubmit(toNewTelemetry(values))
      onClose()
    } catch (err) {
      setServerError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>Add telemetry entry</DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <TextField
              label="Satellite ID"
              placeholder="e.g. SAT-001"
              autoFocus
              value={values.satelliteId}
              onChange={(event) => setValue('satelliteId', event.target.value)}
              error={Boolean(errors.satelliteId)}
              helperText={errors.satelliteId}
            />

            <TextField
              label="Timestamp"
              type="datetime-local"
              value={values.timestamp}
              onChange={(event) => setValue('timestamp', event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              error={Boolean(errors.timestamp)}
              helperText={errors.timestamp}
            />

            <TextField
              label="Altitude (km)"
              type="number"
              value={values.altitude}
              onChange={(event) => setValue('altitude', event.target.value)}
              error={Boolean(errors.altitude)}
              helperText={errors.altitude}
            />

            <TextField
              label="Velocity (km/s)"
              type="number"
              value={values.velocity}
              onChange={(event) => setValue('velocity', event.target.value)}
              error={Boolean(errors.velocity)}
              helperText={errors.velocity}
            />

            <TextField
              label="Health status"
              select
              value={values.status}
              onChange={(event) => setValue('status', event.target.value)}
              sx={{ textTransform: 'capitalize' }}
            >
              {STATUSES.map((status) => (
                <MenuItem key={status} value={status} sx={{ textTransform: 'capitalize' }}>
                  {status}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={saving}>
            Add entry
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
