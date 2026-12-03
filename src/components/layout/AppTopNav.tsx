import { PanelLeft, Search } from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'
import { Link, useLocation } from 'react-router'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { AnimatedThemeToggler } from '@/components/ui/magicui/animated-theme-toggler'
import { ProgressiveBlur } from '@/components/ui/magicui/progressive-blur'
import { Skeleton } from '@/components/ui/skeleton'
import { openCommandPalette } from '@/lib/desktop/events'
import { useOwnerIdentity } from '@/lib/hooks/useOwnerIdentity'
import { usePetSummaries } from '@/lib/hooks/usePetSummaries'
import {
  PETS_PATH,
  PROFILE_PATH,
  bandModel,
  currentScope,
  sectionHref,
  sectionLabel,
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

function ownerInitial(name: string): string {
  const first = name.trim().charAt(0)
  return first === '' ? 'P' : first.toUpperCase()
}

export interface AppTopNavProps {
  /** `aria-expanded` for the one sidebar toggle the app has. */
  sidebarOpen: boolean
  /** False when the rail is forced (<1024): there is nothing to expand to. */
  showSidebarToggle: boolean
  onToggleSidebar: () => void
}

/**
 * nav 02 · Weight & Air (owner pivot 2026-12-03, plan 08 §1b): the band has no
 * visible title and no icons — the section links are the hierarchy.
 *
 *   leading   the bare sidebar toggle, a short 24 px rule, then the scope line
 *   nav       five text-only links: rest 13/500 muted, current 16/700 ink with a
 *             6 px accent dot and extra inline air; hover is ink only, no fill
 *   trailing  search, theme and the owner avatar (unchanged)
 *
 * The page's one `h1` is still here, sr-only: `page-title` keeps its id and the
 * old per-route strings (Home / Bella / Journal / …) for the existing text
 * assertions, but nothing visible prints a section title. `aria-current="page"`
 * sits on the current link, which is unique on every section route.
 */
export function AppTopNav({ sidebarOpen, showSidebarToggle, onToggleSidebar }: AppTopNavProps) {
  const { pathname } = useLocation()
  const pets = usePetSummaries()
  const band = bandModel(pathname, pets)
  const scope = currentScope(pathname)
  const owner = useOwnerIdentity()
  // Option C (plan §1d): the first slot is scope-relative — Home at household
  // level, Overview inside a pet — with no second meaning. Current marking is
  // truthful: the section where there is one, otherwise the first slot only on
  // `/` and on the pet's own home.
  const petHome = scope.petId !== null && scope.section === null
  const navCurrent: SectionKey | null =
    scope.section !== null ? scope.section : petHome ? 'home' : null
  const firstSlot =
    scope.petId !== null
      ? { label: 'Overview', href: `${PETS_PATH}/${encodeURIComponent(scope.petId)}` }
      : { label: 'Home', href: '/' }

  // The band owns the one h1, so it also owns the document title.
  useEffect(() => {
    document.title = band.documentTitle
  }, [band.documentTitle])

  return (
    <header
      data-testid="app-header"
      className="border-border bg-background relative z-30 flex h-[var(--header-height)] w-full shrink-0 items-center border-b transition-[height] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)]"
    >
      <div
        data-testid="band-row"
        className="flex h-full w-full min-w-0 items-center gap-1 px-[var(--page-gutter)] transition-[padding] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)] xl:gap-3"
      >
        {/*
         * nav 02: the one h1 is visually hidden but still first in DOM order,
         * so the page announces its identity before the section list. It keeps
         * `page-title` and its per-route strings.
         */}
        <h1 data-testid="page-title" className="sr-only">
          {band.pet === null ? band.title : <span data-testid="pet-name">{band.pet.name}</span>}
        </h1>

        {showSidebarToggle ? (
          <>
            {/*
             * The only sidebar toggle (nav 01): a bare icon, separated from the
             * band's content by a short rule — not a boxed control or a cell.
             * `aria-expanded` + `aria-controls` describe the column it toggles;
             * below 1024 the rail is forced, so neither renders.
             */}
            <button
              type="button"
              data-testid="sidebar-toggle"
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="pets-sidebar"
              onClick={onToggleSidebar}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex size-[34px] shrink-0 items-center justify-center rounded-[var(--radius)] transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none"
            >
              <PanelLeft aria-hidden="true" className="size-4" />
            </button>
            <span
              data-testid="band-rule"
              aria-hidden="true"
              className="bg-border h-6 w-px shrink-0"
            />
          </>
        ) : null}

        {/*
         * Scope line (plan §1d): `Household · N pets` on household routes; on a
         * pet path it is a breadcrumb — `Household › Bella` — whose Household
         * half is a link home (the in-band way out of a pet). The household
         * overline drops below 1280 as before; the breadcrumb stays at 1024,
         * degrading to the Household link when the row cannot carry the pet
         * name (index.css), and only disappears below 1024.
         */}
        <p
          data-testid="page-section"
          data-breadcrumb={band.breadcrumbPet !== null ? 'true' : undefined}
          className="app-band-overline text-overline text-muted-foreground max-w-[260px] shrink-0 uppercase"
        >
          {band.breadcrumbPet === null ? (
            band.overline
          ) : (
            <span className="app-breadcrumb flex max-w-full min-w-0 items-center gap-1">
              <Link
                to="/"
                aria-label="Household home"
                className="hover:text-foreground focus-visible:ring-ring shrink-0 rounded-sm hover:underline focus-visible:ring-2 focus-visible:outline-none"
              >
                {band.overline}
              </Link>
              <span aria-hidden="true" className="app-breadcrumb-separator shrink-0">
                ›
              </span>
              <span className="app-breadcrumb-pet min-w-0 truncate">{band.breadcrumbPet}</span>
            </span>
          )}
        </p>

        <nav
          data-testid="topnav"
          aria-label="Sections"
          className="flex min-w-0 flex-1 items-center justify-start gap-0 overflow-x-auto min-[1440px]:gap-1 xl:gap-0.5"
        >
          {band.navSections.map((key) => {
            const current = key === navCurrent
            // Option C: the first slot is Home at household level and Overview
            // inside a pet; the rest are ordinary section links.
            const isFirst = key === 'home'
            const href = isFirst ? firstSlot.href : sectionHref(key, band.pet?.id ?? null)
            const label = isFirst ? firstSlot.label : sectionLabel(key)
            const badgeKind =
              key === 'vaccinations'
                ? ('vaccinations' as const)
                : key === 'appointments'
                  ? ('appointments' as const)
                  : null
            return (
              <Link
                key={key}
                to={href}
                data-testid={`topnav-${key}`}
                data-active={current ? 'true' : undefined}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'app-topnav-item relative inline-flex h-9 shrink-0 items-center rounded-md transition-colors duration-[var(--dur-fast)]',
                  'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
                  current
                    ? 'text-foreground gap-1.5 px-2.5 text-[15px]/[22px] font-bold xl:px-3 xl:text-[16px]/[24px]'
                    : 'text-muted-foreground hover:text-foreground gap-1 px-1 text-[12px]/[18px] font-medium xl:px-2 xl:text-small min-[1440px]:px-2.5',
                )}
              >
                {current ? (
                  <span aria-hidden="true" className="bg-primary size-1.5 shrink-0 rounded-full" />
                ) : null}
                <span className="truncate">{label}</span>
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

        <div data-testid="band-actions" className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-testid="header-search"
            aria-label="Search and commands"
            title="Search and commands"
            onClick={() => openCommandPalette()}
            className="border-border bg-card hover:bg-muted focus-visible:ring-ring inline-flex h-9 items-center gap-2 rounded-[var(--radius)] border px-2.5 transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none"
          >
            <Search aria-hidden="true" className="size-4" />
            <span className="text-small hidden min-[1440px]:inline">Search</span>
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
