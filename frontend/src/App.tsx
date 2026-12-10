import RefreshIcon from '@mui/icons-material/Refresh'
import { Alert, Box, Button, Container, Stack, Typography } from '@mui/material'
import TelemetryTable from './components/TelemetryTable'
import { useTelemetry } from './useTelemetry'

export default function App() {
  const {
    query,
    updateQuery,
    page,
    loading,
    error,
    reload,
  } = useTelemetry()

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
              {page.total} entries
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <Button startIcon={<RefreshIcon />} onClick={reload}>
              Refresh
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

        <TelemetryTable
          page={page}
          query={query}
          loading={loading}
          onQueryChange={updateQuery}
        />
      </Stack>
    </Container>
  )
}
