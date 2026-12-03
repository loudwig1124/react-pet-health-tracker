import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

import { NumberTicker } from '@/components/ui/magicui/number-ticker'
import type { HouseholdAttention } from '@/lib/desktop/attention'
import { cn } from '@/lib/utils'

/**
 * H1 KPI Trends (plan 08 P3, REVIEW §6): the four household counters as **one
 * flat strip with hairline dividers** instead of four tinted cards. The status
 * colours stay, but as a dot + the number's tone; the fill is gone.
 *
 * The number is the hero: `text-kpi` (40 px, 700, tabular via NumberTicker) is
 * deliberately larger than the greeting's `text-stat`, and the label/caption
 * stay muted above/below it. The four captions share one grammar — each says
 * what its number counts and never repeats the count — so the strip reads
 * label → value → note:
 *   pets in the household / pets with a past-due dose /
 *   pets due within the N-day window / visits booked Mon–Sun.
 * The old per-cell "2 doses past due" detail was dropped from all four: a dose
 * count only exists for two of the four numbers, so keeping it in one cell
 * would break the shared pattern.
 *
 * Every cell is still the same drill-down link and keeps the F1 test ids and
 * `data-count` attributes the dashboard e2e spec drills into. The strip is the
 * `dashboard-counters` landmark that `layout.spec` measures for the 24 px
 * gutter, so its left/right edges must stay flush with the cards below.
 */

interface KpiCellProps {
  testId: string
  to: string
  value: number
  /** Visible overline label, e.g. "Visits this week". */
  label: string
  /** Accessible noun for `aria-label="N noun"`, e.g. "visits this week". */
  ariaLabel: string
  /** One grammar for all four: what the number counts, never the count. */
  detail: string
  tone: 'neutral' | 'overdue' | 'due-soon' | 'brand'
  /** Mobile 2×2 / desktop 4×1 hairline rules. */
  divider: string
}

export interface HomeKpiStripProps {
  attention: HouseholdAttention
  windowDays: number
}

/** "Pets due within the 30-day window" — the one due-soon caption shape. */
function dueSoonDetail(windowDays: number): string {
  return `Pets due within the ${windowDays}-day window`
}

const VALUE_TONE: Record<KpiCellProps['tone'], string> = {
  neutral: 'text-foreground',
  overdue: 'text-status-overdue',
  'due-soon': 'text-status-due-soon',
  brand: 'text-primary',
}

const DOT_TONE: Record<'overdue' | 'due-soon', string> = {
  overdue: 'bg-status-overdue',
  'due-soon': 'bg-status-due-soon',
}

function KpiCell({ testId, to, value, label, ariaLabel, detail, tone, divider }: KpiCellProps) {
  return (
    <Link
      to={to}
      data-testid={testId}
      data-count={value}
      aria-label={`${value} ${ariaLabel}`}
      className={cn(
        'group focus-visible:ring-ring relative flex min-h-[86px] min-w-0 flex-col justify-center gap-0.5 px-4 py-3 transition-colors duration-[var(--dur-fast)] hover:bg-muted/50 focus-visible:ring-2 focus-visible:-outline-offset-2 focus-visible:outline-none',
        divider,
      )}
    >
      {/* The token already carries 11px / 700 / 0.14em; `uppercase` completes
          the overline treatment. The label stays muted so the number is hero. */}
      <span
        data-testid={`${testId}-label`}
        className="text-overline text-muted-foreground flex items-center gap-1.5 uppercase"
      >
        {tone === 'overdue' || tone === 'due-soon' ? (
          <span aria-hidden="true" className={cn('size-1.5 rounded-full', DOT_TONE[tone])} />
        ) : null}
        {label}
      </span>
      <span className="text-kpi leading-none">
        <NumberTicker
          value={value}
          testId={`${testId}-value`}
          label={ariaLabel}
          className={VALUE_TONE[tone]}
        />
      </span>
      {/*
       * Below 768 the cell is a quarter of a phone, so the caption is allowed
       * to wrap instead of disappearing behind an ellipsis (plan 13 P1: the
       * caption stays readable at 360). Desktop keeps the single truncated
       * line it has always had.
       */}
      <span
        data-testid={`${testId}-detail`}
        className="text-caption text-muted-foreground mt-0.5 truncate max-[767px]:whitespace-normal"
      >
        {detail}
      </span>
      <ArrowRight
        aria-hidden="true"
        className="text-muted-foreground group-hover:text-primary absolute top-3 right-3 size-3.5 opacity-0 transition-opacity duration-[var(--dur-fast)] group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </Link>
  )
}

export function HomeKpiStrip({ attention, windowDays }: HomeKpiStripProps) {
  return (
    <section
      data-testid="dashboard-counters"
      aria-label="Household counters"
      className="border-border bg-card overflow-hidden rounded-xl border"
    >
      {/*
       * 2×2 at the 1024 layout and 4×1 once the content column is wide enough
       * (the design's 1200 breakpoint). Hairline rules are per-cell borders so
       * the strip reads as one object, not four cards. The 2×2 is already the
       * phone layout too (plan 13 P1); only the captions change there.
       */}
      <div className="grid grid-cols-2 min-[1200px]:grid-cols-4">
        <KpiCell
          testId="counter-pets"
          to="/pets"
          value={attention.petCount}
          label="Pets"
          ariaLabel={attention.petCount === 1 ? 'pet' : 'pets'}
          detail="Pets in the household"
          tone="neutral"
          divider=""
        />
        <KpiCell
          testId="counter-overdue"
          to="/vaccinations?status=overdue"
          value={attention.overduePets}
          label="Overdue"
          ariaLabel="overdue"
          detail="Pets with a past-due dose"
          tone="overdue"
          divider="border-border border-l"
        />
        <KpiCell
          testId="counter-due-soon"
          to="/vaccinations?status=due_soon"
          value={attention.dueSoonPets}
          label="Due soon"
          ariaLabel="due soon"
          detail={dueSoonDetail(windowDays)}
          tone="due-soon"
          divider="border-border border-t min-[1200px]:border-t-0 min-[1200px]:border-l"
        />
        <KpiCell
          testId="counter-visits"
          to="/appointments?status=upcoming"
          value={attention.visitsThisWeek}
          label="Visits this week"
          ariaLabel="visits this week"
          detail="Visits booked Mon–Sun"
          tone="brand"
          divider="border-border border-t border-l min-[1200px]:border-t-0"
        />
      </div>
    </section>
  )
}
