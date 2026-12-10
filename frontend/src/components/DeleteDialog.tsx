import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import { useState } from 'react'
import type { Telemetry } from '../types'

interface Props {
  entry: Telemetry
  onConfirm: () => Promise<void>
  onCancel: () => void
}

export default function DeleteDialog({ entry, onConfirm, onCancel }: Props) {
  const [deleting, setDeleting] = useState(false)

  const handleConfirm = async () => {
    // also disables the button, no double delete
    setDeleting(true)
    await onConfirm()
  }

  const readingTime = new Date(entry.timestamp).toLocaleString()

  return (
    <Dialog open onClose={onCancel}>
      <DialogTitle>Delete this entry?</DialogTitle>

      <DialogContent>
        <DialogContentText>
          The {entry.satelliteId} reading from {readingTime} will be permanently deleted.
        </DialogContentText>
      </DialogContent>

      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button color="error" variant="contained" loading={deleting} onClick={handleConfirm}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  )
}
