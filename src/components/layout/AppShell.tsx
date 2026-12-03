import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { Outlet, useLoaderData, useLocation, useNavigate } from 'react-router'

import { useDesktopOverlays } from '@/app/desktop-overlays'
import {
  loadFirstRunSnapshot,
  shouldShowFirstRun,
  useFirstRunRequested,
  type FirstRunSnapshot,
} from '@/app/first-run-state'
import { AppProviders } from '@/app/providers'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { AppTopNav } from '@/components/layout/AppTopNav'
import { MobileShell } from '@/components/layout/MobileShell'
import { Skeleton } from '@/components/ui/skeleton'
import { applyDensity } from '@/lib/density'
import { useDensity } from '@/lib/hooks/useDensity'
import { useIsMobile } from '@/lib/hooks/useIsMobile'
import { useSidebarModel } from '@/lib/hooks/useSidebar'

/** The takeover is only needed on a fresh/reset household: lazy, like a route. */
const FirstRunTakeover = lazy(() => import('@/app/first-run-takeover'))

/**
 * Toasts come from a tiny store, but the outlet is still split out of the eager
 * shell: the first-load gate counts this chunk's dependencies and the M4 gate
 * runs with only a few kB of headroom. The chunk is requested as soon as the
 * shell mounts, so a toast is never lost — this changes the budget line, not
 * the behaviour.
 */
const Toaster = lazy(() =>
  import('@/components/layout/Toaster').then((module) => ({ default: module.Toaster })),
)

/**
 * The command palette is the one overlay: the shell only owns its open/closed
 * state and the component lives in its own lazy chunk, mounted on demand by the
 * `pet-health:command-palette` event from the header Search button.
 */
const CommandPalette = lazy(() =>
  import('@/components/layout/CommandPalette').then((module) => ({
    default: module.CommandPalette,
  })),
)

/**
 * The shell (03 §1): fixed sidebar | content column. The 01 Title Band is the
 * column's real `banner` — it sits **outside** `<main>` so the landmark exists
 * — and `<main>` is the single scroll container below it. Header and content
 * share one page gutter and run the full width of the main area; the band's
 * left pin keeps the nav row at a stable x. Route children are lazy; only the
 * shell is eager (D8).
 *
 * The content owns the page heading now (plan 09): each section page prints a
 * visible `h1` in its page head, every other route owns a sr-only one, and the
 * band renders none. A skip link is the first focusable control so keyboard
 * users can jump past the band and the pets column.
 *
 * M4 adds three cross-cutting pieces here:
 * - the first-run **mode** (03 §5): no pets + an unnamed/reset household hides
 *   the sidebar and header and renders the takeover on any path;
 * - the density preference applied to `<html data-density>` (03 §6);
 * - the single toast outlet (3 s dwell, Undo).
 */
export function AppShell() {
  const navigate = useNavigate()
  const location = useLocation()
  const sidebar = useSidebarModel()
  const scrollRef = useRef<HTMLElement>(null)
  const density = useDensity()
  // Plan 13: the one breakpoint. Below 768 px the frame is MobileShell; the
  // desktop markup below is untouched, so 768 px and up renders exactly as it
  // always has.
  const isMobile = useIsMobile()

  // The root loader has already opened the DB and read this snapshot, so the
  // first paint decides first-run vs shell without a flash; the live query then
  // keeps the gate honest through resets and writes (R10).
  const loadedSnapshot = useLoaderData() as FirstRunSnapshot | null
  const liveSnapshot = useLiveQuery(loadFirstRunSnapshot, [])
  const resetRequested = useFirstRunRequested()
  const snapshot = liveSnapshot ?? loadedSnapshot
  const firstRun =
    snapshot === null
      ? false
      : shouldShowFirstRun({
          hasPets: snapshot.hasPets,
          ownerName: snapshot.ownerName,
          resetRequested,
        })

  const overlays = useDesktopOverlays()

  // Density changes spacing only; the token overrides key off this attribute.
  useEffect(() => {
    applyDensity(density)
  }, [density])

  // Route change returns to the top of the one scroll container (03 §1).
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  if (firstRun && snapshot !== null) {
    return (
      <AppProviders>
        <Suspense fallback={<FirstRunFallback />}>
          <FirstRunTakeover
            snapshot={snapshot}
            onComplete={() => {
              navigate('/')
            }}
          />
        </Suspense>
        <Suspense fallback={null}>
          <Toaster />
        </Suspense>
      </AppProviders>
    )
  }

  // Plan 13 P0: one breakpoint, additive. Below 768 px the mobile frame owns
  // the top bar, the content pane and the bottom tab bar; the desktop frame
  // below is byte-identical from 768 px up (no desktop class or metric moved).
  if (isMobile) {
    return (
      <AppProviders>
        <MobileShell />
        <Suspense fallback={null}>
          <Toaster />
        </Suspense>
      </AppProviders>
    )
  }

  return (
    <AppProviders>
      {/*
       * Skip link (APG): the first focusable element, visible only while
       * focused. `main` takes `tabIndex={-1}` so the target actually receives
       * focus, not just a scroll.
       */}
      <a
        href="#main-content"
        data-testid="skip-link"
        className="border-border bg-card text-small text-foreground focus-visible:ring-ring fixed top-2 left-2 z-50 -translate-y-24 rounded-[var(--radius)] border px-3 py-2 font-medium transition-transform duration-[var(--dur-fast)] focus:translate-y-0 focus-visible:ring-2 focus-visible:outline-none"
      >
        Skip to content
      </a>
      <div
        className="flex h-svh w-full overflow-hidden"
        data-testid="app-shell"
        data-sidebar-mode={sidebar.mode}
      >
        <AppSidebar open={sidebar.open} />
        <div className="flex h-svh min-w-0 flex-1 flex-col">
          {/* A real `banner`: the header is a sibling of `<main>`, never nested. */}
          <AppTopNav
            sidebarOpen={sidebar.open}
            showSidebarToggle={!sidebar.forced}
            onToggleSidebar={sidebar.toggle}
          />
          <main
            id="main-content"
            ref={scrollRef}
            tabIndex={-1}
            className="app-scroll relative min-h-0 flex-1 focus-visible:ring-0 focus-visible:outline-none"
            data-testid="app-scroll"
          >
            <div
              data-testid="app-content"
              className="w-full min-w-0 shrink-0 px-[var(--page-gutter)] pt-6 pb-10 transition-[padding] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)]"
            >
              <div key={location.pathname} className="app-page">
                <Outlet />
              </div>
            </div>
          </main>
        </div>
      </div>
      <Suspense fallback={null}>
        <Toaster />
      </Suspense>
      {overlays.paletteOpen ? (
        <Suspense fallback={null}>
          <CommandPalette onClose={overlays.closePalette} />
        </Suspense>
      ) : null}
    </AppProviders>
  )
}

function FirstRunFallback() {
  return (
    <main
      data-testid="first-run-loading"
      aria-busy="true"
      className="bg-background grid min-h-svh w-full place-items-center px-6 py-10"
    >
      <div className="border-border bg-card flex w-full max-w-5xl flex-col gap-4 rounded-2xl border p-8 shadow-sm">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-9 w-full max-w-sm" />
        <Skeleton className="h-9 w-40" />
      </div>
    </main>
  )
}
