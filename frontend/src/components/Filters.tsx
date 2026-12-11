import { Button, MenuItem, Stack, TextField } from '@mui/material'
import { useEffect, useState } from 'react'
import { STATUSES, type Status, type TelemetryQuery } from '../types'

interface Props {
  query: TelemetryQuery
  onChange: (changes: Partial<TelemetryQuery>) => void
}

export default function Filters({ query, onChange }: Props) {
  // debounced: the query only updates 300ms after typing stops
  const [satelliteIdText, setSatelliteIdText] = useState(query.satelliteId)

  useEffect(() => {
    if (satelliteIdText === query.satelliteId) {
      return
    }

    const timer = setTimeout(() => {
      onChange({ satelliteId: satelliteIdText })
    }, 300)

    return () => clearTimeout(timer)
  }, [satelliteIdText, query.satelliteId, onChange])

  const hasFilters = satelliteIdText !== '' || query.status !== ''

  const clearFilters = () => {
    setSatelliteIdText('')
    onChange({ satelliteId: '', status: '' })
  }

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2 }}>
      <TextField
        label="Satellite ID"
        placeholder="e.g. SAT-001"
        size="small"
        value={satelliteIdText}
        onChange={(event) => setSatelliteIdText(event.target.value)}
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
