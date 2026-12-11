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
import { STATUSES, type NewTelemetry, type Status } from '../types'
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

export default function TelemetryForm({ onSubmit, onClose }: Props) {
  const [errors, setErrors] = useState<FormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const form = new FormData(event.currentTarget)
    const values: FormValues = {
      satelliteId: String(form.get('satelliteId')),
      timestamp: String(form.get('timestamp')),
      altitude: String(form.get('altitude')),
      velocity: String(form.get('velocity')),
      status: form.get('status') as Status,
    }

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
              name="satelliteId"
              label="Satellite ID"
              placeholder="e.g. SAT-001"
              autoFocus
              error={Boolean(errors.satelliteId)}
              helperText={errors.satelliteId}
            />

            <TextField
              name="timestamp"
              label="Timestamp"
              type="datetime-local"
              defaultValue={nowAsInputValue()}
              slotProps={{ inputLabel: { shrink: true } }}
              error={Boolean(errors.timestamp)}
              helperText={errors.timestamp}
            />

            <TextField
              name="altitude"
              label="Altitude (km)"
              type="number"
              error={Boolean(errors.altitude)}
              helperText={errors.altitude}
            />

            <TextField
              name="velocity"
              label="Velocity (km/s)"
              type="number"
              error={Boolean(errors.velocity)}
              helperText={errors.velocity}
            />

            <TextField
              name="status"
              label="Health status"
              select
              defaultValue="healthy"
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
