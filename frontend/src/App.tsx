import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import DeleteDialog from './components/DeleteDialog'
import Filters from './components/Filters'
import TelemetryForm from './components/TelemetryForm'
import TelemetryTable from './components/TelemetryTable'
import type { NewTelemetry, Telemetry } from './types'
import { useTelemetry } from './useTelemetry'

interface Toast {
  open: boolean
  message: string
  severity: 'success' | 'error'
}

export default function App() {
  const {
    query,
    updateQuery,
    rows,
    total,
    loading,
    firstLoad,
    error,
    reload,
    addEntry,
    removeEntry,
  } = useTelemetry()

  const [formOpen, setFormOpen] = useState(false)
  const [entryToDelete, setEntryToDelete] = useState<Telemetry | null>(null)
  const [toast, setToast] = useState<Toast>({
    open: false,
    message: '',
    severity: 'success',
  })

  const showToast = (message: string, severity: Toast['severity']) => {
    setToast({ open: true, message, severity })
  }

  // keep the message or it blanks out mid fade
  const hideToast = () => {
    setToast((current) => ({ ...current, open: false }))
  }

  const handleAdd = async (entry: NewTelemetry) => {
    // if this throws, the form shows the error
    await addEntry(entry)
    showToast('Entry added', 'success')
  }

  const handleDelete = async (entry: Telemetry) => {
    try {
      await removeEntry(entry.id)
      showToast('Entry deleted', 'success')
    } catch (err) {
      showToast((err as Error).message, 'error')
    }

    setEntryToDelete(null)
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Box>
            <Typography variant="h4" component="h1">
              Satellite Telemetry
            </Typography>
            <Typography color="text.secondary">
              {firstLoad ? 'Loading…' : `${total} ${total === 1 ? 'entry' : 'entries'}`}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <Button startIcon={<RefreshIcon />} onClick={reload}>
              Refresh
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setFormOpen(true)}>
              Add entry
            </Button>
          </Stack>
        </Stack>

        {error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={reload}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        <Paper variant="outlined">
          <Filters query={query} onChange={updateQuery} />
          <Divider />
          <TelemetryTable
            rows={rows}
            total={total}
            query={query}
            loading={loading}
            firstLoad={firstLoad}
            onQueryChange={updateQuery}
            onDelete={setEntryToDelete}
          />
        </Paper>
      </Stack>

      {/* only mounted while open, so each open starts with fresh state */}
      {formOpen && (
        <TelemetryForm onSubmit={handleAdd} onClose={() => setFormOpen(false)} />
      )}

      {entryToDelete && (
        <DeleteDialog
          entry={entryToDelete}
          onConfirm={() => handleDelete(entryToDelete)}
          onCancel={() => setEntryToDelete(null)}
        />
      )}

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={hideToast}>
        <Alert severity={toast.severity} variant="filled" onClose={hideToast}>
          {toast.message}
        </Alert>
      </Snackbar>
    </Container>
  )
}
