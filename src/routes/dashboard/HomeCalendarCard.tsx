import { useState } from 'react'
import { Link, useNavigate } from 'react-router'

import AppointmentCalendar from '@/components/app/AppointmentCalendar'
import type { LoggingRhythm } from '@/lib/derivations/home-signals'
import type { UpcomingAppointment } from '@/lib/derivations/upcoming-appointments'
import { localDateFromKey, monthStartKey } from '@/lib/schedule/format'

import { CardHeader } from './card-header'

/**
 * Home row 1's narrow card (plan 12): the shared `/appointments` month calendar,
 * not a second implementation. It marks the days in the visible month that
 * already have a scheduled visit (from the dashboard's loaded rows — no second
 * query), and a day click deep-links to the Appointments page with the page's
 * own `?day=` search state.
 *
 * The logging habit survives as the one-line footer caption (`62 entries · 16
 * this week`) from the same `buildLoggingRhythm` derivation the old chart used;
 * there is no chart, no axes and no second derivation on Home.
 *
 * The card lives in row 1's 280 px pinned grid cell and stretches to it; below
 * 1200 the whole secondary column is hidden, like the chart before it.
 */
export function HomeCalendarCard({
  rhythm,
  upcoming,
  today,
}: {
  rhythm: LoggingRhythm
  upcoming: readonly UpcomingAppointment[]
  /** The shared local "today" the dashboard already derived (R4). */
  today: string
}) {
  const navigate = useNavigate()
  const [month, setMonth] = useState(() => monthStartKey(localDateFromKey(today)))

  const monthPrefix = month.slice(0, 7)
  // A Set keeps the chip and the dots honest when two visits share a day.
  const markedDays = [
    ...new Set(upcoming.map((visit) => visit.day).filter((day) => day.startsWith(monthPrefix))),
  ]

  const entries = rhythm.total90Days === 1 ? '1 entry' : `${rhythm.total90Days} entries`
  const caption = `${entries} · ${rhythm.thisWeek} this week`

  return (
    <section
      data-testid="home-calendar"
      aria-label="Calendar"
      className="border-border bg-card flex min-w-0 flex-col rounded-xl border p-4 max-[767px]:p-2 min-[1200px]:h-full"
    >
      <CardHeader
        title="Calendar"
        count={markedDays.length}
        action={
          <Link
            to="/appointments?view=calendar"
            className="text-small text-primary inline-flex shrink-0 items-center hover:underline max-[767px]:min-h-11"
          >
            Appointments
          </Link>
        }
      />

      <div className="mt-2 flex min-h-0 flex-1 flex-col">
        <AppointmentCalendar
          compact
          month={month}
          selectedDay={null}
          markedDays={markedDays}
          onMonthChange={setMonth}
          onSelectDay={(day) => {
            if (day !== null) {
              navigate(`/appointments?day=${day}`)
            }
          }}
          className="flex-1 border-0 bg-transparent p-0 shadow-none"
        />
      </div>

      <p data-testid="home-calendar-caption" className="text-caption text-muted-foreground mt-2">
        {caption}
      </p>
    </section>
  )
}
