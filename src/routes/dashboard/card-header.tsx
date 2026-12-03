import type { ReactNode } from 'react'

/**
 * One header for every Home card (plan 11's one card language): the title on
 * the left, an optional count chip, and the card's shortcut on the right.
 * Counts sit next to the title or next to the shortcut depending on
 * `countPlacement`; the chip hides at zero, like the band badges.
 */
export function CardHeader({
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
