import { useEffect, useState } from 'react'
import { createTelemetry, deleteTelemetry, listTelemetry } from './api'
import type { NewTelemetry, TelemetryPage, TelemetryQuery } from './types'

export const DEFAULT_QUERY: TelemetryQuery = {
  satelliteId: '',
  status: '',
  sortBy: 'timestamp',
  order: 'desc',
  limit: 10,
  offset: 0,
}

const NO_RESULTS: TelemetryPage = { items: [], total: 0 }

export function useTelemetry() {
  const [query, setQuery] = useState<TelemetryQuery>(DEFAULT_QUERY)
  const [result, setResult] = useState<TelemetryPage>(NO_RESULTS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasLoaded, setHasLoaded] = useState(false)

  // bump to force a refetch
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const newResult = await listTelemetry(query, controller.signal)
        setResult(newResult)
        setError(null)
        setHasLoaded(true)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError((err as Error).message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    load()

    // abort on cleanup or an older response can land after a newer one
    return () => controller.abort()
  }, [query, reloadCount])

  const reload = () => {
    setLoading(true)
    setReloadCount((count) => count + 1)
  }

  const updateQuery = (changes: Partial<TelemetryQuery>) => {
    setLoading(true)

    // anything except a page change goes back to page 1
    const offset = changes.offset ?? 0
    setQuery((current) => ({ ...current, ...changes, offset }))
  }

  // just refetch, the server decides sort order and paging
  const addEntry = async (entry: NewTelemetry) => {
    await createTelemetry(entry)
    reload()
  }

  const removeEntry = async (id: number) => {
    await deleteTelemetry(id)

    // deleted the only row on this page -> go back a page
    const wasOnlyRowOnPage = result.items.length === 1 && query.offset > 0

    if (wasOnlyRowOnPage) {
      updateQuery({ offset: query.offset - query.limit })
    } else {
      reload()
    }
  }

  return {
    query,
    updateQuery,
    rows: result.items,
    total: result.total,
    loading,
    firstLoad: loading && !hasLoaded && !error,
    error,
    reload,
    addEntry,
    removeEntry,
  }
}
