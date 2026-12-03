import { useLiveQuery } from 'dexie-react-hooks'

import { loadAttentionRows } from '@/lib/db/repositories/attention'
import { listJournal } from '@/lib/db/repositories/journal'
import {
  buildDueForecast,
  buildLoggingRhythm,
  type DueForecast,
  type LoggingRhythm,
} from '@/lib/derivations/home-signals'
import {
  computeHouseholdAttention,
  nextVisitDay,
  type HouseholdAttention,
  type NextVisitDay,
} from '@/lib/desktop/attention'
import type { JournalEntry, Pet } from '@/lib/rules/types'

/** How many recent journal rows Home lists; CSS reveals 3–6 by width. */
export const DASHBOARD_RECENT_LIMIT = 6

export interface DashboardData {
  pets: Pet[]
  attention: HouseholdAttention
  nextVisit: NextVisitDay | null
  recentJournal: JournalEntry[]
  /** Plan 08 P3: seven bars — overdue + the six forward months. */
  dueForecast: DueForecast
  /** Plan 08 P3: ten weekly buckets + the 90-day total. */
  loggingRhythm: LoggingRhythm
}

/**
 * F1's read model, live (R10): pets + doses + appointments in one read, the
 * dashboard's recent journal entries, the four counters / attention list
 * derived by `computeHouseholdAttention` from the shared R1/R4 rules, and the
 * two Home trend series (plan 08 P3).
 *
 * The journal read is **wider than the list needs** on purpose: the logging
 * rhythm buckets ten weeks and totals ninety days, so the newest-six limit
 * would silently flatten the chart. `listJournal()` reads the same store and
 * `occurredAt` index the app already had — no schema, index, migration or new
 * query surface. The list still slices back to `DASHBOARD_RECENT_LIMIT`.
 *
 * `windowDays` comes from the R2 settings hook; changing the preference re-runs
 * the query and every counter/detail/forecast legend follows without a reload.
 */
export function useDashboardData(windowDays: number): DashboardData | undefined {
  return useLiveQuery(
    async (): Promise<DashboardData> => {
      const now = new Date()
      const [rows, journal] = await Promise.all([loadAttentionRows(), listJournal()])
      return {
        pets: rows.pets,
        attention: computeHouseholdAttention({
          pets: rows.pets,
          doses: rows.doses,
          appointments: rows.appointments,
          now,
          windowDays,
        }),
        nextVisit: nextVisitDay(rows.appointments, rows.pets, now),
        recentJournal: journal.slice(0, DASHBOARD_RECENT_LIMIT),
        dueForecast: buildDueForecast({ doses: rows.doses, now, windowDays }),
        loggingRhythm: buildLoggingRhythm({ entries: journal, now }),
      }
    },
    [windowDays],
    undefined,
  )
}
