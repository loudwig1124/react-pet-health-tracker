/**
 * Home trend derivations (plan 08 P3 → plan 11).
 *
 * Plan 11 removed the due forecast: Home is a list problem, not a trend
 * problem. The logging rhythm stays as the page's one chart — a habit
 * sparkline, no y-axis — bucketed from the journal rows the dashboard has
 * already loaded. No new query, no schema change, no chart library.
 *
 * Pure in the R3/R4 sense: no React, no Dexie, no `Date.now()` — `now` is a
 * parameter, and every calendar day comes from the shared R4 helpers. The DST
 * case is handled by the same rule as the rest of the app: bucket the **local
 * calendar day**, never the UTC day.
 */

import { weekBounds } from '@/lib/desktop/attention'
import {
  addDays,
  compareDateKeys,
  daysBetween,
  localDayOfInstant,
  todayKey,
} from '@/lib/rules/calendar'
import type { DateKey, JournalEntry } from '@/lib/rules/types'

/** The sparkline's window: ten calendar weeks ending with the current one. */
export const RHYTHM_WEEKS = 10

/** The logging card's total window ("60 entries · 90 days"). */
export const RHYTHM_WINDOW_DAYS = 90

export interface RhythmWeek {
  /** Monday of the week, inclusive. */
  weekStart: DateKey
  /** Sunday of the week, inclusive. */
  weekEnd: DateKey
  count: number
}

export interface LoggingRhythm {
  /** Ten weeks, oldest first; the last bucket is the current week. */
  weeks: RhythmWeek[]
  thisWeek: number
  lastWeek: number
  /** Entries inside the 90 calendar days ending today ("60 entries · 90 days"). */
  total90Days: number
  /** `total90Days` per week across the 13 weeks a 90-day window spans. */
  averagePerWeek: number
}

export interface LoggingRhythmInput {
  /** Every journal row the dashboard loaded (the wider read). */
  entries: readonly JournalEntry[]
  now: Date
  /** Override for tests; defaults to the design's ten weeks. */
  weeks?: number
  /** Override for tests; defaults to the design's 90 days. */
  windowDays?: number
}

/**
 * Ten Monday–Sunday weeks of journal activity, oldest first. The week rule is
 * the shared `weekBounds` from the counters (R4 local day), so the rhythm and
 * "visits this week" can never disagree about where a week starts.
 *
 * The 90-day total is counted separately from the ten-week series: the card
 * says "60 entries · 90 days" while the sparkline shows ten weeks, and the
 * average divides by the 13 weeks a 90-day window spans (the design's 4.6).
 */
export function buildLoggingRhythm(input: LoggingRhythmInput): LoggingRhythm {
  const weeks = input.weeks ?? RHYTHM_WEEKS
  const windowDays = input.windowDays ?? RHYTHM_WINDOW_DAYS
  if (!Number.isInteger(weeks) || weeks < 1) {
    throw new RangeError(`Rhythm weeks must be a positive integer, received ${weeks}`)
  }
  if (!Number.isInteger(windowDays) || windowDays < 1) {
    throw new RangeError(`Rhythm window must be a positive integer, received ${windowDays}`)
  }

  const today = todayKey(input.now)
  const currentWeek = weekBounds(today)
  const firstWeekStart = addDays(currentWeek.start, -7 * (weeks - 1))
  const buckets: RhythmWeek[] = Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(firstWeekStart, index * 7)
    return { weekStart, weekEnd: addDays(weekStart, 6), count: 0 }
  })

  let total90Days = 0
  for (const entry of input.entries) {
    const day = localDayOfInstant(entry.occurredAt)
    if (compareDateKeys(day, firstWeekStart) >= 0 && compareDateKeys(day, currentWeek.end) <= 0) {
      const index = Math.floor(daysBetween(firstWeekStart, day) / 7)
      const bucket = buckets[index]
      if (bucket !== undefined) {
        bucket.count += 1
      }
    }
    // The 90 calendar days ending today; a future-dated row is not "recent".
    const age = daysBetween(day, today)
    if (age >= 0 && age < windowDays) {
      total90Days += 1
    }
  }

  const averagePerWeek = Math.round((total90Days / Math.ceil(windowDays / 7)) * 10) / 10

  return {
    weeks: buckets,
    thisWeek: buckets[weeks - 1]?.count ?? 0,
    lastWeek: buckets[weeks - 2]?.count ?? 0,
    total90Days,
    averagePerWeek,
  }
}
