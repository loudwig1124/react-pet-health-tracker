import { CalendarDays, ClipboardList, House, NotebookPen, Syringe } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link, useLocation } from 'react-router'

import type { ScopePet } from '@/components/layout/ScopeSwitcher'
import {
  PETS_PATH,
  SECTIONS,
  currentScope,
  isSectionActive,
  sectionHref,
  sectionLabel,
  type SectionKey,
} from '@/lib/shell'
import { cn } from '@/lib/utils'

/**
 * The attention badges are the desktop band's component, reused verbatim — and
 * like the band's copy they stay a lazy island so the R1/R4 derivation never
 * enters the eager shell budget (D8). Numbers therefore can't drift between
 * the two frames: same component, same hook, same scope.
 */
const NavAttentionBadge = lazy(() =>
  import('./NavAttentionBadge').then((module) => ({ default: module.NavAttentionBadge })),
)

/** Plan 13's five destinations. `sectionLabel` is the single label source. */
const TAB_ICONS: Record<SectionKey, LucideIcon> = {
  home: House,
  appointments: CalendarDays,
  vaccinations: Syringe,
  records: ClipboardList,
  journal: NotebookPen,
}

/** Only these two sections carry a count (the band's rule, unchanged). */
const TAB_BADGE: Partial<Record<SectionKey, 'vaccinations' | 'appointments'>> = {
  vaccinations: 'vaccinations',
  appointments: 'appointments',
}

export interface MobileTabBarProps {
  /** The frame's one live pet read (no second query inside the bar). */
  pets: readonly ScopePet[] | undefined
}

/**
 * The bottom tab bar (plan 13 §The mobile layout): five destinations, icon +
 * label, `aria-current="page"` on the one the path is in, and the same scoped
 * badges the desktop band shows. It replaces the band's five links below 768 px
 * — the section identity moves from the band to the tab, so the top bar needs
 * no breadcrumb.
 *
 * Every tab is a full-height flex item of a 56 px bar, i.e. ≥44 px tall at any
 * width; the bar itself is the row's only scroller and never scrolls.
 */
export function MobileTabBar({ pets }: MobileTabBarProps) {
  const { pathname } = useLocation()
  const scope = currentScope(pathname)
  // The badge names its scope on pet routes; `null` until the live read lands,
  // exactly like the band (the badge holds rather than printing a placeholder).
  const scopeName =
    scope.petId === null ? null : (pets?.find((pet) => pet.id === scope.petId)?.name ?? null)

  // Home keeps the pet scope: on a pet path the first tab is that pet's home
  // (the overview), which is the same destination the band's first slot uses.
  const homeHref = scope.petId === null ? '/' : `${PETS_PATH}/${scope.petId}`

  return (
    <nav
      data-testid="mobile-tab-bar"
      aria-label="Sections"
      className="app-mobile-tab-bar border-border bg-background z-30 flex w-full shrink-0 items-stretch border-t"
    >
      <ul className="m-0 flex min-w-0 flex-1 list-none items-stretch p-0">
        {SECTIONS.map(({ key }) => {
          const current = isSectionActive(key, pathname)
          const href = key === 'home' ? homeHref : sectionHref(key, scope.petId)
          const badgeKind = TAB_BADGE[key] ?? null
          const Icon = TAB_ICONS[key]
          return (
            <li key={key} className="min-w-0 flex-1">
              <Link
                to={href}
                data-testid={`mobile-tab-${key}`}
                data-active={current ? 'true' : undefined}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'focus-visible:ring-ring relative flex h-full min-h-[var(--touch-target)] w-full min-w-0',
                  'flex-col items-center justify-center gap-1 px-0.5',
                  'transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none',
                  current ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span className="relative inline-flex shrink-0 items-center justify-center">
                  <Icon aria-hidden="true" className={cn('size-5', current && 'stroke-[2.4]')} />
                  {badgeKind === null ? null : (
                    <span className="absolute -top-1.5 -right-2 flex items-center">
                      <Suspense fallback={null}>
                        <NavAttentionBadge
                          kind={badgeKind}
                          petId={scope.petId}
                          scopeName={scopeName}
                        />
                      </Suspense>
                    </span>
                  )}
                </span>
                {/*
                 * Two centred lines of room, never a truncation: "Health
                 * Records" wraps instead of clipping at 360, and the one-line
                 * labels stay optically centred in the same 22 px box.
                 */}
                <span
                  data-testid={`mobile-tab-label-${key}`}
                  className="flex h-[22px] w-full min-w-0 items-center justify-center px-0.5 text-center text-[10px]/[11px] font-medium"
                >
                  {sectionLabel(key)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
