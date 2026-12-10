import DeleteIcon from '@mui/icons-material/Delete'
import {
  Backdrop,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
} from '@mui/material'
import type { Telemetry, TelemetryPage, TelemetryQuery } from '../types'

const STATUS_COLORS: Record<string, 'success' | 'warning' | 'error'> = {
  healthy: 'success',
  warning: 'warning',
  critical: 'error',
}

interface Props {
  page: TelemetryPage
  query: TelemetryQuery
  loading: boolean
  onQueryChange: (changes: Partial<TelemetryQuery>) => void
  onDelete: (entry: Telemetry) => void
}

// TODO: sortable columns
export default function TelemetryTable({ page, query, loading, onQueryChange, onDelete }: Props) {
  return (
    <Paper variant="outlined" sx={{ position: 'relative' }}>
      <Backdrop open={loading} sx={{ position: 'absolute', zIndex: 1 }}>
        <CircularProgress />
      </Backdrop>

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Satellite ID</TableCell>
              <TableCell>Timestamp</TableCell>
              <TableCell align="right">Altitude (km)</TableCell>
              <TableCell align="right">Velocity (km/s)</TableCell>
              <TableCell>Health Status</TableCell>
              <TableCell /> {/* empty header over the delete buttons */}
            </TableRow>
          </TableHead>

          <TableBody>
            {page.items.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{row.satelliteId}</TableCell>
                <TableCell>{new Date(row.timestamp).toLocaleString()}</TableCell>
                <TableCell align="right">{row.altitude.toLocaleString()}</TableCell>
                <TableCell align="right">{row.velocity.toLocaleString()}</TableCell>
                <TableCell>
                  <Chip
                    label={row.status}
                    color={STATUS_COLORS[row.status]}
                    size="small"
                    sx={{ textTransform: 'capitalize' }}
                  />
                </TableCell>
                <TableCell align="right">
                  <IconButton aria-label="Delete" onClick={() => onDelete(row)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}

            {page.items.length === 0 && !loading && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  No telemetry matches these filters
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={page.total}
        page={query.offset / query.limit}
        rowsPerPage={query.limit}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onPageChange={(_event, newPage) => {
          onQueryChange({ offset: newPage * query.limit })
        }}
        onRowsPerPageChange={(event) => {
          onQueryChange({ limit: Number(event.target.value) })
        }}
      />
    </Paper>
  )
}
