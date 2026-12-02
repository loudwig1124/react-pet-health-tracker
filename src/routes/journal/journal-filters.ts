/**
 * Journal feed filters and their URL contract (03 §2–§3, F6).
 *
 * Pet scope is the path (`/pets/:id/journal`), never a query parameter
 * (decision A, T6-01): the scoped page passes its path pet into
 * `filterJournalEntries`. Kind and the free text search ride in the URL so the
 * filtered view survives a reload.
 */
import { JOURNAL_KINDS } from '@/lib/rules/constants'
import type { JournalEntry, JournalKind } from '@/lib/rules/types'

export interface JournalFilters {
  /** `null` = every kind. */
  kind: JournalKind | null
  search: string
}

export const EMPTY_JOURNAL_FILTERS: JournalFilters = Object.freeze({
  kind: null,
  search: '',
})

function isJournalKind(value: string): value is JournalKind {
  return (JOURNAL_KINDS as readonly string[]).includes(value)
}

export function parseJournalFilters(params: URLSearchParams): JournalFilters {
  const kind = params.get('kind')
  return {
    kind: kind !== null && isJournalKind(kind) ? kind : null,
    search: params.get('q') ?? '',
  }
}

/** Writes the filter back, preserving any params this screen does not own. */
export function writeJournalFilters(
  filters: JournalFilters,
  base: URLSearchParams = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(base)
  next.delete('pet')
  next.delete('kind')
  next.delete('q')
  if (filters.kind !== null) {
    next.set('kind', filters.kind)
  }
  if (filters.search.trim() !== '') {
    next.set('q', filters.search.trim())
  }
  return next
}

/** Applies the whole filter set to already-newest-first entries. */
export function filterJournalEntries(
  entries: readonly JournalEntry[],
  filters: JournalFilters,
  petId: string | null = null,
): JournalEntry[] {
  const query = filters.search.trim().toLowerCase()
  return entries.filter((entry) => {
    if (petId !== null && entry.petId !== petId) {
      return false
    }
    if (filters.kind !== null && entry.kind !== filters.kind) {
      return false
    }
    if (query !== '') {
      const haystack = `${entry.note ?? ''} ${entry.kind}`.toLowerCase()
      if (!haystack.includes(query)) {
        return false
      }
    }
    return true
  })
}

export function hasActiveFilters(filters: JournalFilters): boolean {
  return filters.kind !== null || filters.search.trim() !== ''
}
