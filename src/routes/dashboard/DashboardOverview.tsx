import { ArrowRight, CalendarDays, PawPrint, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { Skeleton } from '@/components/ui/skeleton'
import type { AttentionDose } from '@/lib/desktop/attention'
import { formatDayMonth, formatInstantTime, formatWeekdayDayMonth } from '@/lib/format'
import { useDashboardData } from '@/lib/hooks/useDashboardData'
import { useSettings } from '@/lib/hooks/useSettings'
import { localDayOfInstant, relativeDayLabel } from '@/lib/rules/calendar'
import { JOURNAL_KIND_LABELS } from '@/lib/rules/constants'
import type { JournalEntry } from '@/lib/rules/types'
import { cn } from '@/lib/utils'

import { DueForecastCard } from './DueForecastCard'
import { HomeKpiStrip } from './HomeKpiStrip'
import { LoggingRhythmCard } from './LoggingRhythmCard'

/**
 * H1 KPI Trends (plan 08 P3, REVIEW §6, design `docs/design/home/kpi-trends`).
 *
 * Home is a signal board: one flat counter strip, a six-month due forecast, a
 * ten-week logging rhythm, then the two decision-critical cards. At the 1024
 * layout it keeps the forecast and needs-attention and drops the secondary
 * logging / right-hand cards (CSS only, no resize listener). The empty
 * household keeps zero counters and designed chart panels with a next action —
 * no fake axes.
 *
 * The overview is a lazy island (see `DashboardPage`): the charts and the wider
 * journal read live inside this chunk, never the eager shell. The quick log is
 * not here — it rides the page's greeting row, so the write path stays its own
 * lazy island.
 */

function attentionTo(dose: AttentionDose): string {
  // The path is the pet scope; the status filter is the only query state.
  const query = new URLSearchParams()
  query.set('status', dose.status)
  return `/pets/${encodeURIComponent(dose.petId)}/vaccinations?${query.toString()}`
}

/** Home's next-visit rows open the visit's pet scope when it has one. */
function nextVisitTo(petId: string | null, day: string): string {
  const query = new URLSearchParams({ status: 'upcoming', day })
  return petId === null
    ? `/appointments?${query.toString()}`
    : `/pets/${encodeURIComponent(petId)}/appointments?${query.toString()}`
}

function journalDayLabel(entry: JournalEntry, today: string): string {
  const day = localDayOfInstant(entry.occurredAt)
  const relative = relativeDayLabel(day, today)
  if (relative === 'today') {
    return 'Today'
  }
  if (relative === 'yesterday') {
    return 'Yesterday'
  }
  return formatDayMonth(day)
}

/**
 * The desktop's reveal classes implement 03 §3's recent-journal cap (3 / 4 / 5 /
 * 6 rows as the viewport grows) without a resize listener: the six newest are
 * fetched once and CSS hides the overflow. Never on scroll or filter (03 §4).
 * Below 1200 the whole right-hand stack is hidden by the KPI Trends layout, so
 * only the 1280 and 1440 steps are reachable.
 */
const RECENT_VISIBILITY = [
  'flex',
  'flex',
  'flex',
  'hidden min-[1024px]:flex',
  'hidden min-[1280px]:flex',
  'hidden min-[1440px]:flex',
] as const

/**
 * One header for every list card: the title on the left, the card's shortcut on
 * the right. Counts sit next to the title or next to the shortcut depending on
 * `countPlacement`.
 */
function CardHeader({
  title,
  count,
  countPlacement = 'title',
  action,
}: {
  title: string
  count?: number
  countPlacement?: 'title' | 'action'
  action?: ReactNode
}) {
  const badge =
    count !== undefined && count > 0 ? (
      <span
        data-testid={`dashboard-${title.toLowerCase().replace(/\s+/g, '-')}-count`}
        className="bg-muted text-muted-foreground text-caption inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-semibold tabular-nums"
      >
        {count}
      </span>
    ) : null

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <h2 className="text-overline text-muted-foreground">{title}</h2>
        {countPlacement === 'title' ? badge : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {countPlacement === 'action' ? badge : null}
        {action}
      </div>
    </div>
  )
}

/**
 * The reachable empty Home (owner named, no pets): a single next-step card, as
 * the design's empty frame shows. The first-run takeover still owns the
 * brand-new, unnamed household, so this appears only after a reset or when the
 * owner deletes the last pet.
 */
function OnboardingCard() {
  return (
    <section
      data-testid="dashboard-onboarding"
      aria-label="Get started"
      className="border-border bg-card flex flex-wrap items-center gap-4 rounded-xl border p-4"
    >
      <span className="bg-accent-soft text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
        <PawPrint aria-hidden="true" className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-heading">Start your household</h2>
        <p className="text-small text-muted-foreground">
          Add a pet, then log a dose or a visit. Due dates, the forecast and the journal build from
          there.
        </p>
      </div>
      <Link
        to="/pets?new=1"
        data-testid="dashboard-onboarding-add"
        className="bg-primary text-primary-foreground hover:bg-primary/80 focus-visible:ring-ring inline-flex h-9 shrink-0 items-center gap-2 rounded-[var(--radius)] px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <Plus aria-hidden="true" className="size-4" />
        Add pet
      </Link>
    </section>
  )
}

function AttentionRail({ attention }: { attention: readonly AttentionDose[] }) {
  return (
    <section
      data-testid="attention-rail"
      aria-label="Needs attention"
      className="border-border bg-card flex min-w-0 flex-col gap-3 rounded-xl border p-4"
    >
      <CardHeader
        title="Needs attention"
        count={attention.length}
        countPlacement="action"
        action={
          <Link to="/vaccinations" className="text-small text-primary shrink-0 hover:underline">
            View all vaccinations
          </Link>
        }
      />

      {attention.length === 0 ? (
        <p className="text-small text-muted-foreground" data-testid="attention-empty">
          Nothing needs attention. Every tracked booster is in date.
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {attention.map((dose) => (
            <li key={dose.dose.id}>
              <Link
                to={attentionTo(dose)}
                data-testid={`attention-row-${dose.dose.id}`}
                data-status={dose.status}
                className="focus-visible:ring-ring flex items-center gap-3 py-2 focus-visible:ring-2 focus-visible:outline-none"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    dose.status === 'overdue' ? 'bg-status-overdue' : 'bg-status-due-soon',
                  )}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-small truncate font-medium">
                    {dose.petName} · {dose.dose.vaccineName}
                  </span>
                  <span
                    className={`text-caption ${cn(
                      dose.status === 'overdue' ? 'text-status-overdue' : 'text-status-due-soon',
                    )}`}
                  >
                    {dose.phrase}
                  </span>
                </span>
                <span className="text-caption text-muted-foreground inline-flex shrink-0 items-center gap-1">
                  Review
                  <ArrowRight aria-hidden="true" className="size-3" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * One row of a two-column list: date, time, description. Shared by the recent
 * journal and the next visit so a time-stamped event reads the same in both
 * cards — the visit used to stack a bold date line over an italicised block,
 * which made two cards on one screen disagree about how an event looks.
 */
function EventRow({
  testId,
  className,
  to,
  day,
  time,
  text,
  trailing,
}: {
  testId: string
  className?: string
  to?: string
  day: string
  time: string
  text: string
  trailing?: string
}) {
  const content = (
    <>
      <span className="text-caption text-muted-foreground w-20 shrink-0 whitespace-nowrap tabular-nums">
        {day}
      </span>
      <span className="text-caption text-muted-foreground w-12 shrink-0 tabular-nums">{time}</span>
      <span className="text-small min-w-0 flex-1 truncate">{text}</span>
      {trailing === undefined ? null : (
        <span className="text-caption text-muted-foreground shrink-0 tabular-nums">{trailing}</span>
      )}
    </>
  )

  return (
    <li data-testid={testId} className={cn('items-baseline gap-2', className ?? 'flex')}>
      {to === undefined ? (
        content
      ) : (
        <Link
          to={to}
          className="focus-visible:ring-ring flex w-full items-baseline gap-2 rounded-sm focus-visible:ring-2 focus-visible:outline-none"
        >
          {content}
        </Link>
      )}
    </li>
  )
}

function NextVisit({ data }: { data: NonNullable<ReturnType<typeof useDashboardData>> }) {
  const visit = data.nextVisit
  return (
    <section
      data-testid="next-visit"
      aria-label="Next visit"
      className="border-border bg-card flex min-w-0 flex-col gap-2 rounded-xl border p-4"
    >
      <CardHeader
        title="Next visit"
        action={
          <Link to="/appointments" className="text-small text-primary shrink-0 hover:underline">
            All appointments
          </Link>
        }
      />
      {visit === null ? (
        <div className="flex flex-col gap-3" data-testid="next-visit-empty">
          <p className="text-small text-muted-foreground">
            No visit booked. Schedule one from Appointments.
          </p>
          <Link
            to="/appointments"
            data-testid="next-visit-book"
            className="border-border bg-background hover:bg-muted focus-visible:ring-ring text-small inline-flex h-10 w-fit items-center gap-2 rounded-md border px-3 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <CalendarDays aria-hidden="true" className="size-4" />
            Book a visit
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-1" data-testid="next-visit-rows">
          {visit.visits.map((entry) => (
            <EventRow
              key={entry.appointment.id}
              testId={`next-visit-row-${entry.appointment.id}`}
              to={nextVisitTo(entry.appointment.petId, visit.day)}
              day={formatWeekdayDayMonth(visit.day)}
              time={formatInstantTime(entry.appointment.scheduledAt)}
              text={`${entry.petLabel} · ${entry.appointment.purpose}`}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function RecentJournal({ entries, today }: { entries: readonly JournalEntry[]; today: string }) {
  return (
    <section
      data-testid="recent-journal"
      aria-label="Recent journal"
      className="border-border bg-card flex min-w-0 flex-col gap-2 rounded-xl border p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-overline text-muted-foreground">Recent journal</h2>
        <Link to="/journal" className="text-caption text-primary hover:underline">
          View all
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="text-small text-muted-foreground" data-testid="recent-journal-empty">
          Nothing logged yet — use Quick log or open the Journal.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {entries.map((entry, index) => (
            <EventRow
              key={entry.id}
              testId={`recent-journal-row-${entry.id}`}
              className={cn(RECENT_VISIBILITY[index] ?? 'hidden', 'items-baseline gap-2')}
              day={journalDayLabel(entry, today)}
              time={formatInstantTime(entry.occurredAt)}
              text={`${JOURNAL_KIND_LABELS[entry.kind]}${
                entry.note === null || entry.note.trim() === '' ? '' : ` · ${entry.note}`
              }`}
              trailing={entry.durationMinutes === null ? undefined : `${entry.durationMinutes} min`}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

export function DashboardOverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6" data-testid="dashboard-overview-loading" aria-busy="true">
      <Skeleton className="h-[58px] rounded-xl" />
      <Skeleton className="h-[86px] rounded-xl" />
      <div className="grid gap-4 min-[1200px]:grid-cols-[1.85fr_1fr]">
        <Skeleton className="h-[280px] rounded-xl" />
        <Skeleton className="h-[280px] rounded-xl" />
      </div>
      <div className="grid gap-4 min-[1200px]:grid-cols-[1.85fr_1fr]">
        <Skeleton className="h-[260px] rounded-xl" />
        <Skeleton className="h-[260px] rounded-xl" />
      </div>
    </div>
  )
}

/**
 * F1 + H1 — the dashboard overview island.
 *
 * Loaded from `DashboardPage` as a lazy chunk so the new Home composition (KPI
 * strip, forecast + rhythm SVG, attention rail, next visit, recent journal,
 * Number Ticker) cannot push the eager shell over the 200 kB first-load gate.
 * It paints immediately after the shell (counters are the LCP candidate and
 * land well inside 1.5 s), and every counter is a drill-down link to the
 * filtered list.
 */
export function DashboardOverview() {
  const settings = useSettings()
  const data = useDashboardData(settings.dueSoonWindowDays)

  if (data === undefined) {
    return <DashboardOverviewSkeleton />
  }

  const { attention, pets, recentJournal, dueForecast, loggingRhythm } = data

  return (
    <div className="flex flex-col gap-6" data-testid="dashboard-overview">
      {pets.length === 0 ? <OnboardingCard /> : null}

      <HomeKpiStrip
        attention={attention}
        forecast={dueForecast}
        windowDays={settings.dueSoonWindowDays}
      />

      {/*
       * Two unequal columns (1.85fr / 1fr) as the design draws them: the
       * forecast and needs-attention carry the decision, the logging rhythm and
       * the visit/journal stack sit beside them. Below 1200 CSS collapses the
       * row and hides the secondary cards, keeping forecast + attention.
       */}
      <div
        className="grid gap-4 min-[1200px]:grid-cols-[1.85fr_1fr]"
        data-testid="dashboard-charts"
      >
        <DueForecastCard forecast={dueForecast} />
        <SecondarySlot>
          <LoggingRhythmCard rhythm={loggingRhythm} />
        </SecondarySlot>
      </div>

      <div className="grid gap-4 min-[1200px]:grid-cols-[1.85fr_1fr]" data-testid="dashboard-cards">
        <AttentionRail attention={attention.attention} />
        <SecondarySlot>
          <NextVisit data={data} />
          {recentJournal.length === 0 ? null : (
            <RecentJournal entries={recentJournal} today={attention.today} />
          )}
        </SecondarySlot>
      </div>
    </div>
  )
}

/** Hidden below 1200 — the design's "drop the secondary cards at 1024" rule. */
function SecondarySlot({ children }: { children: ReactNode }) {
  return <div className="hidden min-w-0 flex-col gap-4 min-[1200px]:flex">{children}</div>
}
