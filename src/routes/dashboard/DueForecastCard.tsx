import { ArrowRight, Syringe } from 'lucide-react'
import { Link } from 'react-router'

import type { DueForecast, ForecastBar } from '@/lib/derivations/home-signals'

/**
 * H1 KPI Trends — the six-month due forecast (plan 08 P3, REVIEW §6).
 *
 * Hand-rolled inline SVG, no chart library and no new dependency: seven rounded
 * bars (overdue + six months), four gridlines and printed value labels, sized
 * by a fixed `viewBox` so the plot scales with the card without a resize
 * listener. Overdue keeps its own bar — a past due date is a status, not a
 * month — and every bar's value is also printed, so colour is never the only
 * carrier of the number.
 *
 * The empty panel is deliberate: a household with no due dates gets a sentence
 * and a next action, never a fake axis.
 */

const CHART_WIDTH = 704
const CHART_HEIGHT = 190
const PLOT_LEFT = 34
const PLOT_RIGHT = 8
const PLOT_TOP = 22
const BASELINE = 154
const BAR_WIDTH = 34
const BAR_RADIUS = 4

/** A bar with rounded top corners and a square base (the mock's bar shape). */
function barPath(x: number, y: number, width: number, height: number, radius: number): string {
  const r = Math.min(radius, width / 2, height)
  return [
    `M${x} ${y + height}`,
    `L${x} ${y + r}`,
    `Q${x} ${y} ${x + r} ${y}`,
    `L${x + width - r} ${y}`,
    `Q${x + width} ${y} ${x + width} ${y + r}`,
    `L${x + width} ${y + height}`,
    'Z',
  ].join(' ')
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Gridline values up to the tallest bar: 0, step, 2·step, 3·step with a whole
 * step, so the demo's 7 gives 0/2/4/6 and small data gets fewer, honest lines
 * rather than an invented axis.
 */
function gridTicks(max: number): number[] {
  const step = Math.max(1, Math.floor(max / 3))
  return [0, step, step * 2, step * 3].filter((tick) => tick <= max)
}

function doseWord(count: number): string {
  return count === 1 ? 'dose' : 'doses'
}

function monthName(fullLabel: string): string {
  return fullLabel.split(' ')[0] ?? fullLabel
}

/** The whole series as one sentence, for screen readers. */
function describeForecast(forecast: DueForecast): string {
  const overdue =
    forecast.overdueDoses === 0
      ? 'No doses are overdue'
      : `${forecast.overdueDoses} ${doseWord(forecast.overdueDoses)} overdue`
  const months = forecast.bars
    .slice(1)
    .map((bar) =>
      bar.value === 0 ? `none in ${bar.fullLabel}` : `${bar.value} in ${bar.fullLabel}`,
    )
  const last = months[months.length - 1] ?? ''
  const monthSentence = `${months.slice(0, -1).join(', ')} and ${last}`
  const monthSentenceCapitalised =
    monthSentence.length === 0
      ? monthSentence
      : `${monthSentence.charAt(0).toUpperCase()}${monthSentence.slice(1)}`
  const later =
    forecast.laterDoses === 0
      ? ''
      : ` ${forecast.laterDoses} more ${forecast.laterDoses === 1 ? 'falls' : 'fall'} after ${forecast.bars[forecast.bars.length - 1]?.fullLabel ?? 'the window'}.`
  return `${overdue}. ${monthSentenceCapitalised}.${later}`
}

/**
 * Every drawn bar is solid. The status colours carry overdue/due-soon; the
 * forward months all use the brand accent at full strength (no per-bar tint, in
 * either theme). The heavy month is emphasised by its bold axis label and the
 * insight sentence, never by transparency.
 */
function barFill(tone: ForecastBar['tone']): string {
  if (tone === 'overdue') {
    return 'var(--status-overdue)'
  }
  if (tone === 'soon') {
    return 'var(--status-due-soon)'
  }
  return 'var(--brand-accent)'
}

function ForecastChart({ forecast }: { forecast: DueForecast }) {
  const bars = forecast.bars
  const max = Math.max(1, ...bars.map((bar) => bar.value))
  const slot = (CHART_WIDTH - PLOT_LEFT - PLOT_RIGHT) / bars.length
  const yFor = (value: number): number => BASELINE - (value / max) * (BASELINE - PLOT_TOP)
  const ticks = gridTicks(max)

  return (
    <svg
      className="h-auto w-full"
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      role="img"
      aria-labelledby="due-forecast-chart-title"
    >
      <title id="due-forecast-chart-title">Doses due, next six months</title>
      <desc id="due-forecast-chart-desc">{describeForecast(forecast)}</desc>

      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={PLOT_LEFT}
            x2={CHART_WIDTH - PLOT_RIGHT}
            y1={round(yFor(tick))}
            y2={round(yFor(tick))}
            stroke="var(--hairline)"
            strokeWidth={1}
          />
          <text
            x={PLOT_LEFT - 8}
            y={round(yFor(tick)) + 4}
            textAnchor="end"
            fontSize={11}
            className="fill-muted-foreground"
          >
            {tick}
          </text>
        </g>
      ))}
      <line
        x1={PLOT_LEFT}
        x2={CHART_WIDTH - PLOT_RIGHT}
        y1={BASELINE}
        y2={BASELINE}
        stroke="var(--hairline)"
        strokeWidth={1}
      />

      {bars.map((bar, index) => {
        const x = PLOT_LEFT + slot * index + (slot - BAR_WIDTH) / 2
        const top = yFor(bar.value)
        const height = BASELINE - top
        const centre = round(x + BAR_WIDTH / 2)
        const heavy = forecast.heavyMonth?.key === bar.key
        return (
          <g key={bar.key} data-testid={`forecast-bar-${bar.key}`} data-value={bar.value}>
            {bar.value > 0 ? (
              <path
                d={barPath(round(x), round(top), BAR_WIDTH, round(height), BAR_RADIUS)}
                fill={barFill(bar.tone)}
              />
            ) : (
              <path
                d={barPath(round(x), BASELINE - 3, BAR_WIDTH, 3, 1)}
                fill="none"
                stroke="var(--hairline)"
                strokeDasharray="2 3"
                strokeWidth={1}
              />
            )}
            <text
              x={centre}
              y={bar.value > 0 ? round(top) - 7 : BASELINE - 10}
              textAnchor="middle"
              fontSize={12}
              className={bar.value > 0 ? 'fill-foreground font-semibold' : 'fill-muted-foreground'}
            >
              {bar.value}
            </text>
            <text
              x={centre}
              y={BASELINE + 22}
              textAnchor="middle"
              fontSize={12}
              className={heavy ? 'fill-foreground font-semibold' : 'fill-muted-foreground'}
            >
              {bar.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function ForecastLegend({ forecast }: { forecast: DueForecast }) {
  return (
    <div className="text-caption text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="bg-status-overdue size-1.5 rounded-full" />
        {forecast.overdueDoses} overdue {doseWord(forecast.overdueDoses)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="bg-status-due-soon size-1.5 rounded-full" />
        {forecast.dueSoonDoses} due soon
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="bg-primary size-1.5 rounded-full" />
        months ahead
      </span>
      {forecast.heavyMonth === null ? null : (
        <>
          <span aria-hidden="true" className="bg-border h-2.5 w-px" />
          <span className="text-foreground font-medium">
            {monthName(forecast.heavyMonth.fullLabel)} is the heavy month —{' '}
            {forecast.heavyMonth.value} {doseWord(forecast.heavyMonth.value)}.
          </span>
        </>
      )}
    </div>
  )
}

function ForecastEmpty({ laterDoses }: { laterDoses: number }) {
  return (
    <div
      data-testid="due-forecast-empty"
      className="flex flex-1 flex-col items-center justify-center gap-1 px-4 py-6 text-center"
    >
      <span className="bg-accent-soft text-primary mb-2 flex size-10 items-center justify-center rounded-full">
        <Syringe aria-hidden="true" className="size-5" />
      </span>
      <p className="text-small font-medium">
        {laterDoses > 0 ? 'Nothing due in the next six months' : 'No doses on record'}
      </p>
      <p className="text-caption text-muted-foreground max-w-sm">
        {laterDoses > 0
          ? `${laterDoses} ${doseWord(laterDoses)} ${laterDoses === 1 ? 'is' : 'are'} scheduled further out; adjust a due date to bring ${laterDoses === 1 ? 'it' : 'them'} into view.`
          : 'Add a vaccination and its next due date to see the next six months.'}
      </p>
      <Link
        to="/vaccinations?new=1"
        data-testid="due-forecast-empty-action"
        className="border-border bg-background hover:bg-muted focus-visible:ring-ring text-small mt-3 inline-flex h-8 items-center rounded-lg border px-3 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        {laterDoses > 0 ? 'View vaccinations' : 'Add a vaccination'}
      </Link>
    </div>
  )
}

export function DueForecastCard({ forecast }: { forecast: DueForecast }) {
  const empty = forecast.bars.every((bar) => bar.value === 0)

  return (
    <section
      data-testid="due-forecast"
      aria-labelledby="due-forecast-heading"
      className="border-border bg-card flex min-h-[250px] min-w-0 flex-col rounded-xl border p-4 min-[1200px]:min-h-[280px]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="due-forecast-heading" className="text-overline text-muted-foreground">
            Due forecast
          </h2>
          <span className="text-caption text-muted-foreground">next 6 months</span>
        </div>
        <Link
          to="/vaccinations"
          className="text-small text-primary flex shrink-0 items-center gap-1 hover:underline"
        >
          Vaccinations
          <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
      </div>

      {empty ? (
        <ForecastEmpty laterDoses={forecast.laterDoses} />
      ) : (
        <>
          <div className="flex flex-1 flex-col justify-center py-1">
            <ForecastChart forecast={forecast} />
          </div>
          <ForecastLegend forecast={forecast} />
        </>
      )}
    </section>
  )
}
