import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'

import type { VaccinationDueStatus } from '@/lib/rules/types'
import { PETS_PATH, currentScope, sectionHref } from '@/lib/shell'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------- the pure mapping */

/**
 * Plan 13: the dropdown is a **scope** switch, not a destination picker.
 * Choosing a pet keeps the section the reader is in (`/vaccinations` →
 * `/pets/<id>/vaccinations`) and choosing Household goes back to the household
 * route for that same section. Home is household-only, so its pet form is the
 * pet's own home — the overview.
 *
 * Pure and React-free so every branch is unit-tested (`scope-switcher.test.ts`)
 * instead of living as five conditionals across the menu items.
 */
// oxlint-disable-next-line react/only-export-components -- the mapping is pure and exported for its unit test
export function scopeSwitchHref(pathname: string, petId: string | null): string {
  // A trailing slash is the same destination; the path model only knows the
  // canonical form (same rule as `bandModel`).
  const path = pathname.length > 1 ? pathname.replace(/\/+$/u, '') : pathname
  const { section } = currentScope(path)

  if (petId === null) {
    // Household: the current section's household route, otherwise Household home.
    return section === null || section === 'home' ? '/' : sectionHref(section, null)
  }
  if (section === null || section === 'home') {
    return `${PETS_PATH}/${petId}`
  }
  return sectionHref(section, petId)
}

/* --------------------------------------------------------------- pet rows */

/**
 * The row shape the scope switch needs — a subset of the live pet summary, the
 * same way `SidebarPet` narrows it for the desktop column. Declared locally
 * because a presentational component must not import the db layer (oxlint
 * `no-restricted-imports`), not because the fields differ.
 */
export interface ScopePet {
  id: string
  name: string
  dueStatus: VaccinationDueStatus
  overdueDoses: number
  dueSoonDoses: number
}

/* ------------------------------------------------------------- status dot */

/**
 * The same three status tokens the sidebar row and the 72 px rail dot use.
 * Status is never colour-only: every dot renders beside its word below, so the
 * distinction survives greyscale and colour blindness (WCAG 1.4.1).
 */
const DOT_CLASS: Record<VaccinationDueStatus, string> = {
  overdue: 'bg-status-overdue',
  due_soon: 'bg-status-due-soon',
  up_to_date: 'bg-status-up-to-date',
}

function statusText(overdueDoses: number, dueSoonDoses: number): string {
  if (overdueDoses > 0) {
    return `${overdueDoses} overdue`
  }
  if (dueSoonDoses > 0) {
    return `${dueSoonDoses} due soon`
  }
  return 'Up to date'
}

/** The row box every option and the trigger share: never below the 44 px target. */
const ROW_BOX =
  'flex min-h-[var(--touch-target)] w-full items-center gap-2 rounded-[var(--radius)] px-2.5 text-left'

/* -------------------------------------------------------------- component */

/**
 * The mobile top bar's pet scope (plan 13 §The mobile layout): one control that
 * names what the page is scoped to and lists `Household` + every pet with its
 * status dot. It reads the same live pet summary the desktop band and sidebar
 * read — no second query, no separate scope store; the path stays the scope.
 *
 * Implemented as a disclosure (button + list of links) rather than a WAI menu:
 * the options are navigation, so Tab/Enter are the native interaction, the
 * links are middle-clickable, and there is no roving focus to get wrong.
 * Escape and an outside press close it without navigating.
 */
export interface ScopeSwitcherProps {
  /** The frame's one live pet read (no second query inside the switcher). */
  pets: readonly ScopePet[] | undefined
}

export function ScopeSwitcher({ pets }: ScopeSwitcherProps) {
  const { pathname } = useLocation()
  const scope = currentScope(pathname)
  const activePet =
    scope.petId === null ? null : (pets?.find((pet) => pet.id === scope.petId) ?? null)
  // Never invent a name: until the live read lands on a pet path the trigger
  // says "Pet" rather than flashing the household label and changing its mind.
  const scopeLabel = scope.petId === null ? 'Household' : (activePet?.name ?? 'Pet')

  // The panel is open only while the path it was opened on is still the current
  // path: a navigation (a scope option, a tab, Back) closes it by derivation,
  // with no effect and no chance of a stale panel.
  const [openedOn, setOpenedOn] = useState<string | null>(null)
  const open = openedOn === pathname
  const triggerRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: PointerEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpenedOn(null)
      }
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpenedOn(null)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const options = pets ?? []

  return (
    <div ref={rootRef} data-testid="mobile-scope" className="relative min-w-0 flex-1">
      <button
        ref={triggerRef}
        type="button"
        data-testid="mobile-scope-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`Scope: ${scopeLabel}. Change pet or household`}
        onClick={() => {
          setOpenedOn(open ? null : pathname)
        }}
        className={cn(
          ROW_BOX,
          'text-foreground hover:bg-muted focus-visible:ring-ring gap-1.5 font-semibold',
          'transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none',
        )}
      >
        {activePet === null ? null : (
          <span
            aria-hidden="true"
            data-testid="mobile-scope-trigger-dot"
            className={cn('size-2 shrink-0 rounded-full', DOT_CLASS[activePet.dueStatus])}
          />
        )}
        <span data-testid="mobile-scope-label" className="min-w-0 truncate text-[15px]/[20px]">
          {scopeLabel}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'text-muted-foreground size-4 shrink-0 transition-transform duration-[var(--dur-fast)]',
            open && 'rotate-180',
          )}
        />
      </button>

      {open ? (
        <div
          data-testid="mobile-scope-menu"
          className="border-border bg-popover text-popover-foreground absolute top-full left-0 z-50 mt-1 w-[min(17rem,calc(100vw-2rem))] rounded-[var(--radius-card)] border p-1 shadow-lg"
        >
          <ul className="m-0 flex list-none flex-col p-0">
            <li>
              <Link
                to={scopeSwitchHref(pathname, null)}
                data-testid="mobile-scope-household"
                aria-current={scope.petId === null ? 'true' : undefined}
                // MERGE-01: the size token stays outside cn() — tailwind-merge
                // files custom text-* sizes under the colour group and would
                // drop the size beside text-foreground.
                className={`text-small ${cn(
                  ROW_BOX,
                  'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
                  scope.petId === null
                    ? 'text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground font-medium',
                )}`}
              >
                <span className="min-w-0 flex-1 truncate">Household</span>
                {scope.petId === null ? (
                  <Check aria-hidden="true" className="text-primary size-4 shrink-0" />
                ) : null}
              </Link>
            </li>

            {options.map((pet) => {
              const current = pet.id === scope.petId
              return (
                <li key={pet.id}>
                  <Link
                    to={scopeSwitchHref(pathname, pet.id)}
                    data-testid={`mobile-scope-${pet.id}`}
                    data-status={pet.dueStatus}
                    aria-current={current ? 'true' : undefined}
                    // MERGE-01: size outside cn(), colour inside (see above).
                    className={`text-small ${cn(
                      ROW_BOX,
                      'focus-visible:ring-ring gap-2 focus-visible:ring-2 focus-visible:outline-none',
                      current
                        ? 'text-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground font-medium',
                    )}`}
                  >
                    <span
                      aria-hidden="true"
                      className={cn('size-1.5 shrink-0 rounded-full', DOT_CLASS[pet.dueStatus])}
                    />
                    <span className="min-w-0 flex-1 truncate">{pet.name}</span>
                    <span className="text-caption text-muted-foreground shrink-0 tabular-nums">
                      {statusText(pet.overdueDoses, pet.dueSoonDoses)}
                    </span>
                    {current ? (
                      <Check aria-hidden="true" className="text-primary size-4 shrink-0" />
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>

          {pets === undefined ? (
            <p
              data-testid="mobile-scope-loading"
              className="text-caption text-muted-foreground px-2.5 py-2"
            >
              Loading pets…
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
