import { ArrowRight, NotebookPen } from 'lucide-react'
import { Link } from 'react-router'

import type { LoggingRhythm } from '@/lib/derivations/home-signals'
import { formatDayMonth } from '@/lib/format'

/**
 * H1 KPI Trends — the ten-week logging rhythm (plan 08 P3, REVIEW §6).
 *
 * One hand-rolled area + line + ten dots, no chart library. The card answers
 * "are we keeping up?" with the 90-day total, this week vs last week, and the
 * weekly average; the sparkline is the shape of the last ten weeks, not a
 * separate data source. The empty panel replaces the chart rather than drawing
 * a flat line through an invented axis.
 */

const SPARK_WIDTH = 336
const SPARK_HEIGHT = 82
const SPARK_TOP = 8
const SPARK_BASELINE = 62
const SPARK_X0 = 2
const SPARK_X1 = SPARK_WIDTH - 2

function round(value: number): number {
  return Math.round(value * 100) / 100
}

function linePath(points: readonly [number, number][]): string {
  return points
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`)
    .join(' ')
}

function areaPath(points: readonly [number, number][]): string {
  const first = points[0]
  const last = points[points.length - 1]
  if (first === undefined || last === undefined) {
    return ''
  }
  return `${linePath(points)} L${round(last[0])} ${SPARK_BASELINE} L${round(first[0])} ${SPARK_BASELINE} Z`
}

function describeRhythm(rhythm: LoggingRhythm): string {
  const counts = rhythm.weeks.map((week) => week.count)
  const first = rhythm.weeks[0]
  const last = rhythm.weeks[rhythm.weeks.length - 1]
  const total = counts.reduce((sum, count) => sum + count, 0)
  return `Journal entries per week: ${counts.join(', ')}. ${rhythm.thisWeek} this week, ${rhythm.lastWeek} last week, ${total} across the ten weeks${
    first === undefined || last === undefined
      ? ''
      : ` from the week of ${formatDayMonth(first.weekStart)} to the week of ${formatDayMonth(last.weekStart)}`
  }.`
}

function Sparkline({ rhythm }: { rhythm: LoggingRhythm }) {
  const counts = rhythm.weeks.map((week) => week.count)
  const max = Math.max(1, ...counts)
  const step = (SPARK_X1 - SPARK_X0) / Math.max(1, counts.length - 1)
  const points = counts.map(
    (count, index) =>
      [
        round(SPARK_X0 + step * index),
        round(SPARK_BASELINE - (count / max) * (SPARK_BASELINE - SPARK_TOP)),
      ] as [number, number],
  )
  const last = points[points.length - 1]
  const first = rhythm.weeks[0]
  const middle = rhythm.weeks[Math.floor(rhythm.weeks.length / 2)]

  return (
    <svg
      className="h-auto w-full"
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      role="img"
      aria-labelledby="logging-chart-title"
    >
      <title id="logging-chart-title">Journal entries per week</title>
      <desc id="logging-chart-desc">{describeRhythm(rhythm)}</desc>
      <path d={areaPath(points)} fill="var(--brand-accent)" fillOpacity={0.1} />
      <path
        d={linePath(points)}
        fill="none"
        stroke="var(--brand-accent)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map(([x, y], index) => (
        <circle
          key={rhythm.weeks[index]?.weekStart ?? index}
          cx={x}
          cy={y}
          r={2.4}
          fill="var(--brand-accent)"
        />
      ))}
      {last === undefined ? null : (
        <>
          <circle cx={last[0]} cy={last[1]} r={7} fill="var(--brand-accent)" fillOpacity={0.14} />
          <circle
            cx={last[0]}
            cy={last[1]}
            r={4}
            fill="var(--brand-accent)"
            stroke="var(--card)"
            strokeWidth={2}
          />
        </>
      )}
      <line
        x1={0}
        x2={SPARK_WIDTH}
        y1={SPARK_BASELINE}
        y2={SPARK_BASELINE}
        stroke="var(--hairline)"
        strokeWidth={1}
      />
      <text x={SPARK_X0} y={SPARK_HEIGHT - 2} fontSize={11} className="fill-muted-foreground">
        {first === undefined ? '' : formatDayMonth(first.weekStart)}
      </text>
      <text
        x={SPARK_WIDTH / 2}
        y={SPARK_HEIGHT - 2}
        fontSize={11}
        textAnchor="middle"
        className="fill-muted-foreground"
      >
        {middle === undefined ? '' : formatDayMonth(middle.weekStart)}
      </text>
      <text
        x={SPARK_X1}
        y={SPARK_HEIGHT - 2}
        fontSize={11}
        textAnchor="end"
        className="fill-muted-foreground"
      >
        This week
      </text>
    </svg>
  )
}

function LoggingEmpty() {
  return (
    <div
      data-testid="logging-rhythm-empty"
      className="flex flex-1 flex-col items-center justify-center gap-1 px-4 py-6 text-center"
    >
      <span className="bg-accent-soft text-primary mb-2 flex size-10 items-center justify-center rounded-full">
        <NotebookPen aria-hidden="true" className="size-5" />
      </span>
      <p className="text-small font-medium">Nothing logged yet</p>
      <p className="text-caption text-muted-foreground max-w-sm">
        Quick log a walk, a feed or a note; the weekly rhythm appears here.
      </p>
      <Link
        to="/journal"
        data-testid="logging-rhythm-empty-action"
        className="border-border bg-background hover:bg-muted focus-visible:ring-ring text-small mt-3 inline-flex h-8 items-center rounded-lg border px-3 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        Open the journal
      </Link>
    </div>
  )
}

export function LoggingRhythmCard({ rhythm }: { rhythm: LoggingRhythm }) {
  // Only an actually empty journal gets the empty panel; entries older than
  // the ten-week series still render the real (flat) sparkline with their total.
  const empty = rhythm.total90Days === 0 && rhythm.weeks.every((week) => week.count === 0)

  return (
    <section
      data-testid="logging-rhythm"
      aria-labelledby="logging-heading"
      className="border-border bg-card flex min-h-[250px] min-w-0 flex-col rounded-xl border p-4 min-[1200px]:min-h-[280px]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="logging-heading" className="text-overline text-muted-foreground">
            Logging
          </h2>
          <span className="text-caption text-muted-foreground">10 weeks</span>
        </div>
        <Link
          to="/journal"
          className="text-small text-primary flex shrink-0 items-center gap-1 hover:underline"
        >
          Journal
          <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
      </div>

      {empty ? (
        <LoggingEmpty />
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-3 pt-2">
          <div className="flex items-baseline gap-2">
            <span data-testid="logging-total" className="text-display leading-none tabular-nums">
              {rhythm.total90Days}
            </span>
            <span className="text-caption text-muted-foreground max-w-[7rem]">
              entries · 90 days
            </span>
          </div>
          <Sparkline rhythm={rhythm} />
          <div className="text-caption text-muted-foreground flex items-center justify-between gap-2">
            <span>
              <strong className="text-foreground font-semibold tabular-nums">
                {rhythm.thisWeek}
              </strong>{' '}
              this week
            </span>
            <span>
              <strong className="text-foreground font-semibold tabular-nums">
                {rhythm.lastWeek}
              </strong>{' '}
              last week
            </span>
            <span className="tabular-nums">{rhythm.averagePerWeek.toFixed(1)} / week</span>
          </div>
        </div>
      )}
    </section>
  )
}
