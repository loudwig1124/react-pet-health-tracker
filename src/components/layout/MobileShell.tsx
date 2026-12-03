import { useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router'

import { MobileTabBar } from '@/components/layout/MobileTabBar'
import { ScopeSwitcher } from '@/components/layout/ScopeSwitcher'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AnimatedThemeToggler } from '@/components/ui/magicui/animated-theme-toggler'
import { Skeleton } from '@/components/ui/skeleton'
import { useOwnerIdentity } from '@/lib/hooks/useOwnerIdentity'
import { usePetSummaries } from '@/lib/hooks/usePetSummaries'
import { PROFILE_PATH, bandModel } from '@/lib/shell'

function ownerInitial(name: string): string {
  const first = name.trim().charAt(0)
  return first === '' ? 'P' : first.toUpperCase()
}

/**
 * The mobile frame (plan 13 P0): top bar, one scroll pane, bottom tab bar.
 *
 * AppShell chooses it below 768 px and the desktop frame above — this component
 * is the *only* difference between the two shells; the routes, cards, badges,
 * dialogs and derivations stay single-source. Metrics are tokens:
 *
 *   top bar   52 px + safe-area top   (scope dropdown · theme · avatar)
 *   content   16 px gutter            (the shared --page-gutter below 1024)
 *   tab bar   56 px + safe-area bottom (five destinations, icon + label)
 *
 * Because the frame is a flex column at `100svh`, the content pane is the only
 * scroller and the bars can never overlap it — that is what makes a deep link
 * and a keyboard-opened sheet behave on a phone.
 *
 * One live pet read feeds both the scope dropdown and the tab-bar badges, so the
 * frame subscribes once (the desktop frame's band + sidebar already share this
 * same read-model).
 */
export function MobileShell() {
  const { pathname } = useLocation()
  const pets = usePetSummaries()
  const owner = useOwnerIdentity()
  const scrollRef = useRef<HTMLElement>(null)

  // The band owns document.title on the desktop shell; the mobile frame has no
  // band, so the frame derives it from the same pure model.
  useEffect(() => {
    document.title = bandModel(pathname, pets).documentTitle
  }, [pathname, pets])

  // Route change returns to the top of the one scroll container (03 §1).
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <>
      {/*
       * The same skip link the desktop frame opens with, for the same reason:
       * the first focusable control must jump past the bar and the tab bar.
       * `main` takes `tabIndex={-1}` so the target actually receives focus.
       */}
      <a
        href="#main-content"
        data-testid="skip-link"
        className="border-border bg-card text-small text-foreground focus-visible:ring-ring fixed top-2 left-2 z-50 -translate-y-24 rounded-[var(--radius)] border px-3 py-2 font-medium transition-transform duration-[var(--dur-fast)] focus:translate-y-0 focus-visible:ring-2 focus-visible:outline-none"
      >
        Skip to content
      </a>

      <div
        data-testid="app-shell"
        data-shell="mobile"
        className="bg-background flex h-svh w-full flex-col overflow-hidden"
      >
        <header
          data-testid="mobile-top-bar"
          className="app-mobile-top-bar border-border bg-background relative z-30 flex w-full shrink-0 items-center gap-1 border-b px-[var(--page-gutter)]"
        >
          <ScopeSwitcher pets={pets} />

          <div data-testid="mobile-bar-actions" className="flex shrink-0 items-center gap-1">
            {/* Magic UI AnimatedThemeToggler, the desktop band's control. */}
            <AnimatedThemeToggler className="size-[var(--touch-target)]" />

            {owner === undefined ? (
              <Skeleton className="size-[var(--touch-target)] rounded-full" />
            ) : (
              <Link
                to={PROFILE_PATH}
                data-testid="header-profile"
                aria-label={owner === null ? 'Profile' : `Profile — ${owner.name}`}
                title={owner === null ? 'Profile' : `Profile — ${owner.name}`}
                className="focus-visible:ring-ring inline-flex size-[var(--touch-target)] items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
              >
                <Avatar className="size-9">
                  <AvatarFallback className="bg-accent-soft text-small text-primary font-semibold">
                    {ownerInitial(owner?.name ?? '')}
                  </AvatarFallback>
                </Avatar>
              </Link>
            )}
          </div>
        </header>

        <main
          id="main-content"
          ref={scrollRef}
          tabIndex={-1}
          className="app-scroll relative min-h-0 flex-1 focus-visible:ring-0 focus-visible:outline-none"
          data-testid="app-scroll"
        >
          <div
            data-testid="app-content"
            className="w-full min-w-0 shrink-0 px-[var(--page-gutter)] pt-4 pb-6"
          >
            <div key={pathname} className="app-page">
              <Outlet />
            </div>
          </div>
        </main>

        <MobileTabBar pets={pets} />
      </div>
    </>
  )
}
