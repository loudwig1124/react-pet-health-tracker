import {
  CalendarDays,
  FileHeart,
  LayoutDashboard,
  NotebookPen,
  Search,
  Syringe,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link, useLocation } from 'react-router'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AnimatedThemeToggler } from '@/components/ui/magicui/animated-theme-toggler'
import { ProgressiveBlur } from '@/components/ui/magicui/progressive-blur'
import { Skeleton } from '@/components/ui/skeleton'
import { openCommandPalette } from '@/lib/desktop/events'
import { useOwnerIdentity } from '@/lib/hooks/useOwnerIdentity'
import {
  PROFILE_PATH,
  SECTIONS,
  currentScope,
  isSectionActive,
  sectionHref,
  type SectionKey,
} from '@/lib/shell'
import { cn } from '@/lib/utils'

/**
 * F2 counts are a lazy island: the badge imports the R1/R4 derivation, which
 * must not enter the eager shell budget. Hidden while zero; the nav item is
 * fully usable before it lands.
 */
const NavAttentionBadge = lazy(() =>
  import('./NavAttentionBadge').then((module) => ({ default: module.NavAttentionBadge })),
)

const NAV_ICONS: Record<SectionKey, LucideIcon> = {
  home: LayoutDashboard,
  appointments: CalendarDays,
  vaccinations: Syringe,
  records: FileHeart,
  journal: NotebookPen,
}

function ownerInitial(name: string): string {
  const first = name.trim().charAt(0)
  return first === '' ? 'P' : first.toUpperCase()
}

/**
 * The contextual top nav (07 §3.1): the five sections, the palette trigger, the
 * theme toggle and the owner avatar. The PetLog wordmark lives in the sidebar's
 * brand row (link home); the top nav deliberately has no second logo. Sections
 * come from
 * `SECTIONS` — a data list, not hard-coded markup — and every href is resolved
 * from the current path, so the same item has two scopes:
 *
 *   household:  /appointments          scoped: /pets/:id/appointments
 *
 * Home always targets `/` (decision 1). `aria-current="page"` plus the accent
 * pill/bottom bar make the active section visible and announceable.
 */
export function AppTopNav() {
  const { pathname } = useLocation()
  const scope = currentScope(pathname)
  const owner = useOwnerIdentity()

  return (
    <header
      data-testid="app-header"
      className="border-border bg-background sticky top-0 z-30 flex h-[var(--header-height)] w-full shrink-0 items-center border-b transition-[height] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)]"
    >
      <div className="relative flex h-full w-full min-w-0 items-center gap-3 px-[var(--page-gutter)] transition-[padding] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)]">
        <nav
          data-testid="topnav"
          aria-label="Sections"
          // Below xl the sidebar is expanded (240 px) while the viewport is at
          // its narrowest, so the five labels need the tighter rhythm: without
          // it the last label ("Journal") is clipped once the attention badge
          // renders (t5 gate, 1024 x 768 measured 21 px of nav overflow).
          className="flex min-w-0 flex-1 items-center gap-0 overflow-x-auto xl:gap-0.5"
        >
          {SECTIONS.map((section) => {
            const Icon = NAV_ICONS[section.key]
            const active = isSectionActive(section.key, pathname)
            const badgeKind =
              section.key === 'vaccinations'
                ? ('vaccinations' as const)
                : section.key === 'appointments'
                  ? ('appointments' as const)
                  : null
            return (
              <Link
                key={section.key}
                to={sectionHref(section.key, scope.petId)}
                data-testid={`topnav-${section.key}`}
                data-active={active}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'app-topnav-item text-small relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2 transition-colors duration-[var(--dur-fast)] xl:px-2.5',
                  'text-muted-foreground hover:bg-muted hover:text-foreground',
                  'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
                  active && 'bg-accent-soft text-accent-foreground font-medium',
                )}
              >
                <Icon aria-hidden="true" className="app-nav-icon hidden size-4 shrink-0 xl:block" />
                <span className="truncate">{section.label}</span>
                {badgeKind === null ? null : (
                  <span className="ml-0 flex shrink-0 items-center xl:ml-0.5">
                    <Suspense fallback={null}>
                      <NavAttentionBadge kind={badgeKind} />
                    </Suspense>
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-testid="header-search"
            aria-label="Search and commands"
            title="Search and commands"
            onClick={() => openCommandPalette()}
            className="border-border bg-card hover:bg-muted focus-visible:ring-ring inline-flex h-9 items-center gap-2 rounded-[var(--radius)] border px-2.5 transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none"
          >
            <Search aria-hidden="true" className="size-4" />
            <span className="text-small hidden min-[1200px]:inline">Search</span>
          </button>

          {/* Magic UI AnimatedThemeToggler, controlled by the app theme store. */}
          <AnimatedThemeToggler />

          {/* Profile leaves the sidebar and lives here (decision B). */}
          {owner === undefined ? (
            <Skeleton className="size-9 rounded-full" />
          ) : (
            <Link
              to={PROFILE_PATH}
              data-testid="header-profile"
              aria-label={owner === null ? 'Profile' : `Profile — ${owner.name}`}
              title={owner === null ? 'Profile' : `Profile — ${owner.name}`}
              className="focus-visible:ring-ring inline-flex size-9 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
            >
              <Avatar className="size-9">
                <AvatarFallback className="bg-accent-soft text-small text-primary font-semibold">
                  {ownerInitial(owner?.name ?? '')}
                </AvatarFallback>
              </Avatar>
            </Link>
          )}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-full h-4">
        <ProgressiveBlur position="bottom" height="16px" blurLevels={[1, 2, 4, 8]} />
      </div>
    </header>
  )
}
