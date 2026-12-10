// keep in sync with backend/app/schemas.py
// TODO: generate from /openapi.json instead?

export type Status = 'healthy' | 'warning' | 'critical'

export const STATUSES: Status[] = ['healthy', 'warning', 'critical']

export interface Telemetry {
  id: number
  satelliteId: string
  timestamp: string // ISO 8601, UTC
  altitude: number
  velocity: number
  status: Status
}

export type NewTelemetry = Omit<Telemetry, 'id'>

export interface TelemetryPage {
  items: Telemetry[]
  total: number
}

export type SortField = 'satelliteId' | 'timestamp' | 'altitude' | 'velocity' | 'status'

// '' = no filter
export interface TelemetryQuery {
  satelliteId: string
  status: Status | ''
  sortBy: SortField
  order: 'asc' | 'desc'
  limit: number
  offset: number
}
