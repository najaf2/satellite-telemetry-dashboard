import DeleteIcon from '@mui/icons-material/Delete'
import {
  Box,
  Chip,
  CircularProgress,
  Fade,
  IconButton,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
} from '@mui/material'
import type { SortField, Status, Telemetry, TelemetryQuery } from '../types'

// `field` doubles as the sortBy value
const COLUMNS: { field: SortField; label: string; alignRight?: boolean }[] = [
  { field: 'satelliteId', label: 'Satellite ID' },
  { field: 'timestamp', label: 'Timestamp' },
  { field: 'altitude', label: 'Altitude (km)', alignRight: true },
  { field: 'velocity', label: 'Velocity (km/s)', alignRight: true },
  { field: 'status', label: 'Health Status' },
]

const STATUS_COLORS: Record<Status, 'success' | 'warning' | 'error'> = {
  healthy: 'success',
  warning: 'warning',
  critical: 'error',
}

function formatNumber(value: number) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 3 })
}

function formatTime(timestamp: string) {
  return new Date(timestamp).toLocaleString()
}

interface Props {
  rows: Telemetry[]
  total: number
  query: TelemetryQuery
  loading: boolean
  firstLoad: boolean
  onQueryChange: (changes: Partial<TelemetryQuery>) => void
  onDelete: (entry: Telemetry) => void
}

export default function TelemetryTable({
  rows,
  total,
  query,
  loading,
  firstLoad,
  onQueryChange,
  onDelete,
}: Props) {
  // same column flips the direction, a new column starts desc
  const handleSort = (field: SortField) => {
    let order: 'asc' | 'desc' = 'desc'

    if (query.sortBy === field && query.order === 'desc') {
      order = 'asc'
    }

    onQueryChange({ sortBy: field, order })
  }

  return (
    <Box sx={{ position: 'relative' }}>
      {loading && !firstLoad && <LinearProgress sx={{ position: 'absolute', width: '100%' }} />}

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {COLUMNS.map((column) => (
                <TableCell key={column.field} align={column.alignRight ? 'right' : 'left'}>
                  <TableSortLabel
                    active={query.sortBy === column.field}
                    direction={query.sortBy === column.field ? query.order : 'desc'}
                    onClick={() => handleSort(column.field)}
                  >
                    {column.label}
                  </TableSortLabel>
                </TableCell>
              ))}

              {/* empty header over the delete buttons */}
              <TableCell />
            </TableRow>
          </TableHead>

          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{row.satelliteId}</TableCell>
                <TableCell>{formatTime(row.timestamp)}</TableCell>
                <TableCell align="right">{formatNumber(row.altitude)}</TableCell>
                <TableCell align="right">{formatNumber(row.velocity)}</TableCell>
                <TableCell>
                  <Chip
                    label={row.status}
                    color={STATUS_COLORS[row.status]}
                    variant="outlined"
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

            {rows.length === 0 && !loading && (
              <TableRow>
                <TableCell colSpan={COLUMNS.length + 1} align="center" sx={{ py: 6 }}>
                  No telemetry matches these filters
                </TableCell>
              </TableRow>
            )}

            {firstLoad && (
              // the 1s delay stops this flashing up if the server's already awake
              <Fade in style={{ transitionDelay: '1s' }}>
                <TableRow>
                  <TableCell colSpan={COLUMNS.length + 1} align="center" sx={{ py: 6 }}>
                    <CircularProgress sx={{ mb: 2 }} />
                    <Box>Starting the server… This can take up to a minute on the first visit.</Box>
                  </TableCell>
                </TableRow>
              </Fade>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={total}
        page={query.offset / query.limit}
        rowsPerPage={query.limit}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onPageChange={(_event, page) => {
          onQueryChange({ offset: page * query.limit })
        }}
        onRowsPerPageChange={(event) => {
          onQueryChange({ limit: Number(event.target.value) })
        }}
      />
    </Box>
  )
}
