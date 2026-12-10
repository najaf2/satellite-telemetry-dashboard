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

const EMPTY_PAGE: TelemetryPage = { items: [], total: 0 }

export function useTelemetry() {
  const [query, setQuery] = useState<TelemetryQuery>(DEFAULT_QUERY)
  const [page, setPage] = useState<TelemetryPage>(EMPTY_PAGE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // bump to force a refetch
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const newPage = await listTelemetry(query, controller.signal)
        setPage(newPage)
        setError(null)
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

    // 300ms debounce on the satellite id search
    const timer = setTimeout(load, 300)

    // abort on cleanup or an older response can land after a newer one
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, reloadCount])

  const reload = () => {
    setLoading(true)
    setReloadCount((count) => count + 1)
  }

  const updateQuery = (changes: Partial<TelemetryQuery>) => {
    setLoading(true)

    // anything except a page change goes back to page 1
    setQuery((current) => ({ ...current, offset: 0, ...changes }))
  }

  // just refetch, the server decides sort order and paging
  const addEntry = async (entry: NewTelemetry) => {
    await createTelemetry(entry)
    reload()
  }

  const removeEntry = async (id: number) => {
    await deleteTelemetry(id)

    // deleted the only row on this page -> go back a page
    const wasOnlyRowOnPage = page.items.length === 1 && query.offset > 0

    if (wasOnlyRowOnPage) {
      updateQuery({ offset: query.offset - query.limit })
    } else {
      reload()
    }
  }

  return {
    query,
    updateQuery,
    page,
    loading,
    error,
    reload,
    addEntry,
    removeEntry,
  }
}
