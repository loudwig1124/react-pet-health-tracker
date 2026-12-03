import { ArrowRight, PawPrint, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { Skeleton } from '@/components/ui/skeleton'
import type { AttentionDose } from '@/lib/desktop/attention'
import { formatDayMonth, formatInstantTime } from '@/lib/format'
import { useDashboardData } from '@/lib/hooks/useDashboardData'
import { useSettings } from '@/lib/hooks/useSettings'
import { localDayOfInstant, relativeDayLabel } from '@/lib/rules/calendar'
import { JOURNAL_KIND_LABELS } from '@/lib/rules/constants'
import type { JournalEntry } from '@/lib/rules/types'
import { cn } from '@/lib/utils'

import { CardHeader } from './card-header'
import { HomeCalendarCard } from './HomeCalendarCard'
import { HomeKpiStrip } from './HomeKpiStrip'
import { NextAppointmentsCard } from './NextAppointmentsCard'

/**
 * Home composition (plan 11, content over charts).
 *
 * Below the flat KPI strip Home is two content rows:
 *
 *   row 1  Next appointments (wide)  ·  Calendar (narrow)      280 px, both
 *   row 2  Needs attention (wide)    ·  Recent journal (narrow) natural
 *
 * The due forecast and the separate Next visit card are gone — the forecast
 * re-projected the Vaccinations page, and the appointments card's first row is
 * the next visit. Plan 12 replaces the logging chart with the shared month
 * calendar; the habit survives as the calendar card's one caption line.
 * Below 1200 CSS collapses the rows and hides the secondary cards, keeping the
 * appointments card and the attention rail. Plan 13 P1 reverses that one rule
 * on a phone: below 768 the same cards flex and stack, so everything is
 * readable at 390/360 without changing the ≥768 desktop layout.
 *
 * The overview is a lazy island (see `DashboardPage`): the cards and the wider
 * journal read live inside this chunk, never the eager shell. The quick log is
 * not here — it rides the page's greeting row, so the write path stays its own
 * lazy island.
 */

/** Journal rows read Today / Yesterday before the short date (03 §3). */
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
 * Below 1200 the whole right-hand stack is hidden by the plan-11 layout, so only
 * the 1280 and 1440 steps are reachable.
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
          Add a pet, then log a dose or a visit. Due dates, appointments and the journal build from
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
          <Link
            to="/vaccinations"
            className="text-small text-primary inline-flex shrink-0 items-center hover:underline max-[767px]:min-h-11"
          >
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
                to={`/pets/${encodeURIComponent(dose.petId)}/vaccinations?${new URLSearchParams({ status: dose.status }).toString()}`}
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
 * One row of the recent-journal list: date, time, description; a duration sits
 * on the right when the entry has one.
 */
function EventRow({
  testId,
  className,
  day,
  time,
  text,
  trailing,
}: {
  testId: string
  className?: string
  day: string
  time: string
  text: string
  trailing?: string
}) {
  return (
    <li data-testid={testId} className={cn('items-baseline gap-2', className ?? 'flex')}>
      <span className="text-caption text-muted-foreground w-20 shrink-0 whitespace-nowrap tabular-nums">
        {day}
      </span>
      <span className="text-caption text-muted-foreground w-12 shrink-0 tabular-nums">{time}</span>
      <span className="text-small min-w-0 flex-1 truncate">{text}</span>
      {trailing === undefined ? null : (
        <span className="text-caption text-muted-foreground shrink-0 tabular-nums">{trailing}</span>
      )}
    </li>
  )
}

function RecentJournal({ entries, today }: { entries: readonly JournalEntry[]; today: string }) {
  return (
    <section
      data-testid="recent-journal"
      aria-label="Recent journal"
      className="border-border bg-card flex h-full min-w-0 flex-col gap-2 rounded-xl border p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-overline text-muted-foreground">Recent journal</h2>
        <Link
          to="/journal"
          className="text-caption text-primary inline-flex items-center hover:underline max-[767px]:min-h-11 max-[767px]:min-w-11 max-[767px]:justify-center"
        >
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
      <div className="grid gap-4 min-[1200px]:h-[280px] min-[1200px]:grid-cols-[1.85fr_1fr]">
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
 * F1 + H1 — the dashboard overview island (plan 11 composition).
 *
 * Loaded from `DashboardPage` as a lazy chunk so Home's cards and Number Ticker
 * cannot push the eager shell over the 200 kB first-load gate. It paints
 * immediately after the shell (counters are the LCP candidate and land well
 * inside 1.5 s), and every counter is a drill-down link to the filtered list.
 */
export function DashboardOverview() {
  const settings = useSettings()
  const data = useDashboardData(settings.dueSoonWindowDays)

  if (data === undefined) {
    return <DashboardOverviewSkeleton />
  }

  const { attention, pets, upcoming, recentJournal, loggingRhythm } = data

  return (
    <div className="flex flex-col gap-6" data-testid="dashboard-overview">
      {pets.length === 0 ? <OnboardingCard /> : null}

      <HomeKpiStrip attention={attention} windowDays={settings.dueSoonWindowDays} />

      {/*
       * Plan 11/12: content over charts. Row 1 is pinned to 280 px so the
       * appointments card and the Calendar card share the row by construction;
       * row 2 is natural height. Below 1200 CSS collapses the rows and hides
       * the secondary cards, keeping Next appointments + Needs attention —
       * except on a phone (<768), where P1 stacks all five cards.
       */}
      <div
        className="grid gap-4 min-[1200px]:h-[280px] min-[1200px]:grid-cols-[1.85fr_1fr]"
        data-testid="dashboard-appointments-row"
      >
        <NextAppointmentsCard visits={upcoming} />
        <SecondarySlot>
          <HomeCalendarCard rhythm={loggingRhythm} upcoming={upcoming} today={attention.today} />
        </SecondarySlot>
      </div>

      <div className="grid gap-4 min-[1200px]:grid-cols-[1.85fr_1fr]" data-testid="dashboard-cards">
        <AttentionRail attention={attention.attention} />
        {recentJournal.length === 0 ? null : (
          <SecondarySlot>
            <RecentJournal entries={recentJournal} today={attention.today} />
          </SecondarySlot>
        )}
      </div>
    </div>
  )
}

/**
 * Hidden below 1200 on desktop — the plan-11 layout keeps the two decision
 * cards only. Plan 13 P1 makes the same slot visible again below 768, so the
 * Calendar and Recent journal join the phone's one column instead of being
 * hidden by a desktop breakpoint; `max-[767px]` and `min-[1200px]` never
 * overlap, so the desktop rules keep their exact output.
 */
function SecondarySlot({ children }: { children: ReactNode }) {
  return (
    <div className="hidden min-w-0 flex-col gap-4 max-[767px]:flex min-[1200px]:flex">
      {children}
    </div>
  )
}
