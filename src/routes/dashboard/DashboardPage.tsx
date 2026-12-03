import { lazy, Suspense, useState } from 'react'

import { HiddenPageTitle } from '@/components/layout/PageToolbar'
import { Skeleton } from '@/components/ui/skeleton'
import { useOwnerIdentity } from '@/lib/hooks/useOwnerIdentity'
import { usePetSummaries } from '@/lib/hooks/usePetSummaries'
import { DEFAULT_OWNER_NAME } from '@/lib/rules/constants'
import { formatWeekdayDate, greetingForDate, greetingName } from '@/lib/summary-format'

import { QuickLogSlot } from './QuickLogSlot'

/**
 * The F1 + H1 overview (flat KPI strip, plan 11/12's Next appointments +
 * Calendar row, Needs attention + Recent journal row, quick log) is an
 * immediately-mounted lazy island. The `/` route is part of the first-load budget (01 D8),
 * and the composition must not push the shell over 200 kB; the island's
 * skeleton reserves the layout so there is no shift when it lands (06 M5
 * performance pass).
 */
const DashboardOverview = lazy(() =>
  import('./DashboardOverview').then((module) => ({ default: module.DashboardOverview })),
)

/**
 * `/` — the desktop dashboard (03 §3, 05 F1, plan 08 P3). The route owns the
 * single `h1` now (plan 09): Home has no visible heading, so it is sr-only and
 * the content opens with the date + greeting, as the adopted Home concept draws
 * it; the first chunk keeps only this opener (with the lazy quick-log slot on
 * its right) and the overview boundary.
 */
export function DashboardPage() {
  const owner = useOwnerIdentity()
  // The light summary rows are already in the eager shell graph (the sidebar
  // reads the same projection); this keeps the quick-log picker lazy without
  // pulling the pet/zod write repositories into the first-load chunk.
  const petSummaries = usePetSummaries()
  const quickLogPets = (petSummaries ?? []).map((pet) => ({ id: pet.id, name: pet.name }))
  // The date line is read once per visit, like the Flutter home header.
  const [now] = useState(() => new Date())

  if (owner === undefined) {
    return (
      <div data-testid="dashboard-page" className="flex flex-col gap-6">
        <HiddenPageTitle>Home</HiddenPageTitle>
        <div className="flex flex-col gap-1">
          <Skeleton className="h-4 w-40 rounded" />
          <Skeleton className="h-8 w-64 rounded" />
        </div>
        <Skeleton className="h-[58px] rounded-xl" />
        <Skeleton className="h-[86px] rounded-xl" />
        <Skeleton className="h-[280px] rounded-xl" />
      </div>
    )
  }

  const name = greetingName(owner?.name ?? '', DEFAULT_OWNER_NAME)

  return (
    <div data-testid="dashboard-page" className="flex flex-col gap-6">
      <HiddenPageTitle>Home</HiddenPageTitle>
      {/*
       * Approved KPI frame: the opener is one row — date + greeting on the
       * left, quick log right-aligned (not stacked above the strip). At 1024
       * the bar wraps under the greeting instead of squeezing it.
       */}
      <section
        data-testid="dashboard-greeting-row"
        aria-label="Household summary"
        className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3"
      >
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-caption text-muted-foreground" data-testid="dashboard-date">
            {formatWeekdayDate(now)}
          </p>
          <h2 className="text-stat" data-testid="dashboard-greeting">
            {greetingForDate(now)}
            {name === null ? '' : `, ${name}`}
          </h2>
          <p className="text-small text-muted-foreground">Everything stays on this computer.</p>
        </div>
        <div className="ml-auto flex max-w-full min-w-0 justify-end">
          <QuickLogSlot pets={quickLogPets} />
        </div>
      </section>

      <Suspense fallback={<DashboardOverviewFallback />}>
        <DashboardOverview />
      </Suspense>
    </div>
  )
}

/** The island skeleton without a second lazy import (keeps the fallback instant). */
function DashboardOverviewFallback() {
  return (
    <div className="flex flex-col gap-6" data-testid="dashboard-overview-loading" aria-busy="true">
      <Skeleton className="h-[58px] rounded-xl" />
      <Skeleton className="h-[86px] rounded-xl" />
      <Skeleton className="h-[280px] rounded-xl" />
      <Skeleton className="h-[260px] rounded-xl" />
    </div>
  )
}
