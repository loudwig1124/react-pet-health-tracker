import { lazy, Suspense, useEffect, useState } from 'react'

import { Skeleton } from '@/components/ui/skeleton'

/**
 * The dashboard's quick-log slot — placed on the greeting row at the right
 * (approved KPI Trends frame: date + greeting on the left, quick log on the
 * same line, then the flat strip below).
 *
 * The interactive half is a lazy island of its own: the first-load budget
 * counts the `/` route chunk, so the journal write path and toast store arrive
 * after first paint on an idle callback; the placeholder keeps the bar's
 * footprint so nothing shifts when it lands.
 */
const QuickLogIsland = lazy(() =>
  import('./QuickLogIsland').then((module) => ({ default: module.QuickLogIsland })),
)

export interface QuickLogSlotProps {
  pets: readonly { id: string; name: string }[]
}

export function QuickLogSlot({ pets }: QuickLogSlotProps) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout?: number }) => number
      cancelIdleCallback?: (handle: number) => void
    }
    if (typeof idleWindow.requestIdleCallback === 'function') {
      const handle = idleWindow.requestIdleCallback(() => setReady(true), { timeout: 1000 })
      return () => idleWindow.cancelIdleCallback?.(handle)
    }
    const timer = window.setTimeout(() => setReady(true), 100)
    return () => window.clearTimeout(timer)
  }, [])

  const placeholder = (
    <section
      aria-label="Quick log"
      aria-busy={ready ? undefined : 'true'}
      data-testid="quick-log-placeholder"
      className="border-border bg-card flex flex-wrap items-center gap-3 rounded-xl border p-3"
    >
      <span className="text-overline text-muted-foreground shrink-0">Quick log</span>
      <Skeleton className="h-7 w-[9.5rem] rounded-md" />
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className="h-7 w-14 rounded-md" />
      ))}
    </section>
  )

  if (!ready) {
    return placeholder
  }
  return (
    <Suspense fallback={placeholder}>
      <QuickLogIsland pets={pets} />
    </Suspense>
  )
}
