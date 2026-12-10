import { Button, MenuItem, Stack, TextField } from '@mui/material'
import { STATUSES, type Status, type TelemetryQuery } from '../types'

interface Props {
  query: TelemetryQuery
  onChange: (changes: Partial<TelemetryQuery>) => void
}

// TODO debounce the search box here instead of in useTelemetry?
export default function Filters({ query, onChange }: Props) {
  const hasFilters = query.satelliteId !== '' || query.status !== ''

  const clearFilters = () => {
    onChange({ satelliteId: '', status: '' })
  }

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
      <TextField
        label="Satellite ID"
        placeholder="e.g. SAT-001"
        size="small"
        value={query.satelliteId}
        onChange={(event) => onChange({ satelliteId: event.target.value })}
      />

      <TextField
        select
        label="Health status"
        size="small"
        sx={{ minWidth: 180, textTransform: 'capitalize' }}
        value={query.status}
        onChange={(event) => onChange({ status: event.target.value as Status | '' })}
      >
        <MenuItem value="">All</MenuItem>
        {STATUSES.map((status) => (
          <MenuItem key={status} value={status} sx={{ textTransform: 'capitalize' }}>
            {status}
          </MenuItem>
        ))}
      </TextField>

      <Button disabled={!hasFilters} onClick={clearFilters}>
        Clear filters
      </Button>
    </Stack>
  )
}
