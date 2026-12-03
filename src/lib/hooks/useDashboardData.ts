import { useLiveQuery } from 'dexie-react-hooks'

import { loadAttentionRows } from '@/lib/db/repositories/attention'
import { listJournal } from '@/lib/db/repositories/journal'
import { buildLoggingRhythm, type LoggingRhythm } from '@/lib/derivations/home-signals'
import {
  buildUpcomingAppointments,
  type UpcomingAppointment,
} from '@/lib/derivations/upcoming-appointments'
import { computeHouseholdAttention, type HouseholdAttention } from '@/lib/desktop/attention'
import type { JournalEntry, Pet } from '@/lib/rules/types'

/** How many recent journal rows Home lists; CSS reveals 3–6 by width. */
export const DASHBOARD_RECENT_LIMIT = 6

export interface DashboardData {
  pets: Pet[]
  attention: HouseholdAttention
  /** Plan 11: scheduled visits strictly after now, soonest first. */
  upcoming: UpcomingAppointment[]
  recentJournal: JournalEntry[]
  /** Plan 08 P3 (kept by plan 11): ten weekly buckets + the 90-day total. */
  loggingRhythm: LoggingRhythm
}

/**
 * F1's read model, live (R10): pets + doses + appointments in one read, the
 * dashboard's recent journal entries, the four counters / attention list
 * derived by `computeHouseholdAttention` from the shared R1/R4 rules, the
 * upcoming appointments for plan 11's Next appointments card, and the logging
 * rhythm (the one chart plan 11 keeps).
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
        upcoming: buildUpcomingAppointments({
          appointments: rows.appointments,
          pets: rows.pets,
          now,
        }),
        recentJournal: journal.slice(0, DASHBOARD_RECENT_LIMIT),
        loggingRhythm: buildLoggingRhythm({ entries: journal, now }),
      }
    },
    [windowDays],
    undefined,
  )
}
