import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * The content toolbar that replaced `PageHeading`'s meta/action slots (nav 01,
 * owner decision 2026-12-02). The band owns the page's only `h1`, so a route
 * keeps only what the old heading carried beyond the title: one meta line on
 * the left and the page's primary action on the right. The test ids
 * (`page-meta`, `page-actions`) survive the move.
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
