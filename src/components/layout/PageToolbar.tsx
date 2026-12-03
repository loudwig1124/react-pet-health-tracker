import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * The content toolbar that replaced `PageHeading`'s meta/action slots (nav 01,
 * owner decision 2026-12-02). `/pets` and `/profile` keep the meta line on the
 * left and the page's primary action on the right; both test ids (`page-meta`,
 * `page-actions`) survive from the old heading.
 *
 * Plan 09 (V1 page head) leaves this component alone on purpose: the four
 * section pages use `PageHead` below, which is a different anatomy (a two-line
 * identity block with the action centred against it). Keeping them separate
 * means `/pets` and `/profile` can never be restyled by a head change.
 */
export interface PageToolbarProps {
  /** Counts, a date or a one-line summary of the page's data. */
  meta?: ReactNode
  /** The page's primary action(s). */
  actions?: ReactNode
  className?: string
}

export function PageToolbar({ meta, actions, className }: PageToolbarProps) {
  if (meta == null && actions == null) {
    return null
  }
  return (
    <div
      data-testid="page-toolbar"
      className={cn('flex flex-wrap items-center justify-between gap-3', className)}
    >
      {meta == null ? (
        <span aria-hidden="true" />
      ) : (
        <p data-testid="page-meta" className="text-small text-muted-foreground">
          {meta}
        </p>
      )}
      {actions == null ? null : (
        <div data-testid="page-actions" className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  )
}

/**
 * V1 page head (plan 09, owner decision after the design round): the section
 * name as the route's one visible `h1`, one meta line stating scope + amount,
 * and the page's primary action(s) right-aligned and vertically centred on the
 * head block. It sits beside `PageToolbar` rather than becoming a mode of it:
 * the two have different anatomy, and `/pets` and `/profile` must keep the
 * meta-only toolbar exactly as shipped.
 *
 * Below 768 (plan 13 P1) the same head goes compact: the title drops to the
 * `text-heading` step, the meta keeps its place directly under it, and the
 * action stays inline but grows to a 44 px touch target. Every mobile rule is
 * behind `max-[767px]`, so the ≥768 head is the shipped desktop head.
 */
export interface PageHeadProps {
  /** The section name; this becomes the route's single `h1` (`page-title`). */
  title: string
  /**
   * Scope + amount, one line: never the pet name (the band breadcrumb carries
   * it), never the section name (the h1 says it) and never a duplicated count.
   */
  meta?: ReactNode
  /** The page's primary action(s), right-aligned and centred on the head. */
  actions?: ReactNode
  className?: string
}

export function PageHead({ title, meta, actions, className }: PageHeadProps) {
  return (
    <div
      data-testid="page-head"
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-6 gap-y-2',
        'max-[767px]:items-start max-[767px]:gap-y-3',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-2">
        {/*
         * The route's one `h1`: 24/30 at 600, the larger of the two measured
         * sizes (20/26 was the working hypothesis) and the one that keeps the
         * meta on ONE line at 1024. Spacing follows the approved V1 mockup:
         * 8 px to the meta line below, then 24 px to the secondary row, which
         * lands the table tops at 254 (Vaccinations) / 236 (Appointments).
         * On a phone it is the compact 17/24 step — still the page's title,
         * but not a desktop-sized 24 px line on a 360 px screen.
         */}
        <h1 data-testid="page-title" className="text-title max-[767px]:text-heading">
          {title}
        </h1>
        {meta == null ? null : (
          <p data-testid="page-meta" className="text-small text-muted-foreground">
            {meta}
          </p>
        )}
      </div>
      {actions == null ? null : (
        <div
          data-testid="page-actions"
          className="flex flex-wrap items-center gap-2 max-[767px]:*:min-h-11"
        >
          {actions}
        </div>
      )}
    </div>
  )
}

/**
 * The route's one `h1` on pages that carry no visible heading (plan 09 §Heading
 * ownership). Keeping the `page-title` contract in one place is what stops a
 * route from drifting into two headings or none.
 */
export function HiddenPageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 data-testid="page-title" className="sr-only">
      {children}
    </h1>
  )
}
