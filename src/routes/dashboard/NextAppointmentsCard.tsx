import { Link } from 'react-router'

import { AppointmentStatusChip } from '@/components/app/ScheduleChips'
import type { UpcomingAppointment } from '@/lib/derivations/upcoming-appointments'
import { formatDateTime } from '@/lib/format'

import { CardHeader } from './card-header'

/** Plan 11: the wide row-1 card shows at most four visits; the chip counts all. */
export const NEXT_APPOINTMENTS_LIMIT = 4

/**
 * Next appointments (plan 11) — the content card that replaced the due
 * forecast. Four rows at most, `When · Pet · Status`, soonest first; the header
 * carries the full upcoming count and the way to the Appointments page. Clinic
 * and purpose stay on that page (the card is a glance, not a duplicate table).
 *
 * The rows are static text, like the attention rail: the only actions are the
 * header link and the empty-state booking action, so the card adds no second
 * focus target per row. Liveness comes from the dashboard's live query.
 */
export function NextAppointmentsCard({ visits }: { visits: readonly UpcomingAppointment[] }) {
  const rows = visits.slice(0, NEXT_APPOINTMENTS_LIMIT)

  return (
    <section
      data-testid="next-appointments"
      aria-label="Next appointments"
      className="border-border bg-card flex min-w-0 flex-col rounded-xl border p-4 min-[1200px]:h-[280px]"
    >
      <CardHeader
        title="Next appointments"
        count={visits.length}
        action={
          <Link
            to="/appointments"
            className="text-small text-primary inline-flex shrink-0 items-center hover:underline max-[767px]:min-h-11"
          >
            All appointments
          </Link>
        }
      />

      {rows.length === 0 ? (
        <div
          data-testid="next-appointments-empty"
          className="flex flex-1 flex-col items-start justify-center gap-3"
        >
          <p className="text-small text-muted-foreground">No upcoming visits</p>
          <Link
            to="/appointments?new=1"
            data-testid="next-appointments-book"
            className="border-border bg-background hover:bg-muted focus-visible:ring-ring text-small inline-flex h-8 items-center rounded-lg border px-3 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none max-[767px]:min-h-11"
          >
            Book visit
          </Link>
        </div>
      ) : (
        <ul
          data-testid="next-appointments-rows"
          aria-label="Upcoming visits"
          className="divide-border mt-2 flex flex-col divide-y"
        >
          {rows.map(({ appointment, petLabel }) => (
            <li
              key={appointment.id}
              data-testid={`next-appointment-${appointment.id}`}
              className="flex h-[52px] items-center gap-3 max-[767px]:h-auto max-[767px]:flex-wrap max-[767px]:gap-y-0.5 max-[767px]:py-2"
            >
              {/*
               * Phone (plan 13 P1): the fixed 152 px date column plus the status
               * chip leave too little room for the pet at 360, so the date takes
               * its own line and the pet + chip share the second one. Desktop is
               * untouched — the row stays the shipped 52 px three-column line.
               */}
              <span className="text-small w-[9.5rem] shrink-0 truncate tabular-nums max-[767px]:w-full">
                {formatDateTime(appointment.scheduledAt)}
              </span>
              <span className="text-small min-w-0 flex-1 truncate">{petLabel}</span>
              <span className="shrink-0">
                <AppointmentStatusChip status={appointment.status} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
