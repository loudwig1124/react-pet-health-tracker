/**
 * Home trend derivations (plan 08 P3, design REVIEW §6 "KPI Trends").
 *
 * Home answers three questions before anything else: is anything wrong, what is
 * coming due, and are we keeping up? The counters answer the first; this module
 * answers the other two from rows the dashboard has **already loaded** — no new
 * query, no schema change, no chart library:
 *
 * - `buildDueForecast`: buckets every current dose by the local month of its
 *   next due date across the next six months, with **overdue as its own bar**,
 *   not a month. The first bar is the past; the six following bars are the
 *   current month plus the next five.
 * - `buildLoggingRhythm`: buckets the household journal into ten Monday–Sunday
 *   weeks (oldest first) plus the 90-day total the card prints.
 *
 * Pure in the R3/R4 sense: no React, no Dexie, no `Date.now()` — `now` is a
 * parameter, and every calendar day comes from the shared R4 helpers. The DST
 * case is handled by the same rule as the rest of the app: bucket the **local
 * calendar day**, never the UTC day.
 *
 * The forecast re-ranks doses with R1's `currentDoses` **per pet**: a superseded
 * overdue history row must not reappear as a forecast bar, and the same vaccine
 * name on two pets is two doses.
 */

import { weekBounds } from '@/lib/desktop/attention'
import {
  addDays,
  compareDateKeys,
  daysBetween,
  localDayOfInstant,
  todayKey,
} from '@/lib/rules/calendar'
import type { DateKey, JournalEntry, Vaccination } from '@/lib/rules/types'
import { currentDoses, doseDueStatus, type VaccinationDoseInput } from '@/lib/rules/vaccination-due'

/** The design's forward window: the current month plus five more. */
export const FORECAST_MONTHS = 6

/** The sparkline's window: ten calendar weeks ending with the current one. */
export const RHYTHM_WEEKS = 10

/** The logging card's total window ("60 entries · 90 days"). */
export const RHYTHM_WINDOW_DAYS = 90

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/**
 * The bar's semantic group. `overdue` is the first bar; a month is `soon` when
 * at least one of its doses is inside the due-soon window, otherwise `later`.
 * The component maps these to the status tokens; the value is always printed,
 * so colour is never the only carrier.
 */
export type ForecastTone = 'overdue' | 'soon' | 'later'

export interface ForecastBar {
  /** `overdue` or the bucket's `YYYY-MM`. */
  key: string
  /** Axis label: "Overdue", "Dec", "Jan", … */
  label: string
  /** Accessible label: "Overdue", "December 2026", … */
  fullLabel: string
  value: number
  tone: ForecastTone
}

export interface DueForecast {
  /** Seven bars: overdue, then the six forward months oldest first. */
  bars: ForecastBar[]
  /** Current doses already past their due date. */
  overdueDoses: number
  /** Current doses inside the due-soon window (the chart's amber legend). */
  dueSoonDoses: number
  /** Current doses due after the six-month window (never drawn, described). */
  laterDoses: number
  /** The fullest forward month, first on a tie; null when every month is empty. */
  heavyMonth: ForecastBar | null
}

export interface DueForecastInput {
  /** Every vaccination row the dashboard already loaded. */
  doses: readonly Vaccination[]
  now: Date
  /** The R2 due-soon window, so the legend matches the counters. */
  windowDays: number
  /** Override for tests; defaults to the design's six forward months. */
  months?: number
}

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

/** The month index of a fixed-width local date key; monotonic across years. */
function monthIndexOf(key: DateKey): number {
  return Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1
}

function monthKeyOf(index: number): string {
  const year = Math.floor(index / 12)
  const month = index - year * 12 + 1
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`
}

function monthName(index: number): string {
  const month = ((index % 12) + 12) % 12
  return MONTH_NAMES[month] ?? ''
}

function monthYearOf(index: number): string {
  return `${monthName(index)} ${Math.floor(index / 12)}`
}

/**
 * Every pet's current dose (R1's newest-per-vaccine ranking, applied **per
 * pet** — `currentDoses` groups by vaccine, so the household rows must be split
 * by pet first or two pets' Rabies doses would collapse into one).
 */
function currentHouseholdDoses(doses: readonly Vaccination[]): VaccinationDoseInput[] {
  const byPet = new Map<string, Vaccination[]>()
  for (const dose of doses) {
    const existing = byPet.get(dose.petId)
    if (existing === undefined) {
      byPet.set(dose.petId, [dose])
    } else {
      existing.push(dose)
    }
  }
  return [...byPet.values()].flatMap((petDoses) => currentDoses(petDoses))
}

/** The fullest forward month; ties keep the earlier month. */
function heaviestMonth(bars: readonly ForecastBar[]): ForecastBar | null {
  let heavy: ForecastBar | null = null
  for (const bar of bars) {
    if (bar.value > 0 && (heavy === null || bar.value > heavy.value)) {
      heavy = bar
    }
  }
  return heavy
}

/**
 * The six-month due forecast. `overdue` is deliberately a separate bar: a past
 * due date is a status, not a month, and folding it into the current month
 * would make "December" mean both "already late" and "due in December".
 */
export function buildDueForecast(input: DueForecastInput): DueForecast {
  const months = input.months ?? FORECAST_MONTHS
  if (!Number.isInteger(months) || months < 1) {
    throw new RangeError(`Forecast months must be a positive integer, received ${months}`)
  }

  const today = todayKey(input.now)
  const startMonth = monthIndexOf(today)
  const monthBars: ForecastBar[] = Array.from({ length: months }, (_, offset) => {
    const index = startMonth + offset
    const name = monthName(index)
    return {
      key: monthKeyOf(index),
      label: name.slice(0, 3),
      fullLabel: monthYearOf(index),
      value: 0,
      tone: 'later',
    }
  })

  let overdueDoses = 0
  let dueSoonDoses = 0
  let laterDoses = 0

  for (const dose of currentHouseholdDoses(input.doses)) {
    const dueDate = dose.nextDueDate
    if (dueDate == null) {
      continue
    }
    // R1 decides overdue/due-soon, so the chart cannot disagree with the rail.
    const status = doseDueStatus(dueDate, today, input.windowDays)
    if (status === 'due_soon') {
      dueSoonDoses += 1
    }
    if (status === 'overdue') {
      overdueDoses += 1
      continue
    }
    const offset = monthIndexOf(dueDate) - startMonth
    if (offset < 0) {
      // Unreachable for a non-overdue date; kept so a malformed row can never
      // be silently dropped from every bar.
      overdueDoses += 1
      continue
    }
    if (offset >= months) {
      laterDoses += 1
      continue
    }
    const bar = monthBars[offset]
    if (bar !== undefined) {
      bar.value += 1
      if (status === 'due_soon') {
        bar.tone = 'soon'
      }
    }
  }

  return {
    bars: [
      {
        key: 'overdue',
        label: 'Overdue',
        fullLabel: 'Overdue',
        value: overdueDoses,
        tone: 'overdue',
      },
      ...monthBars,
    ],
    overdueDoses,
    dueSoonDoses,
    laterDoses,
    heavyMonth: heaviestMonth(monthBars),
  }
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
