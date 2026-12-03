import { LayoutGrid, Plus } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'

import { PetAvatar } from '@/components/app/PetAvatar'
import { PetLogMark } from '@/components/brand/PetLogMark'
import { PetLogWordmark } from '@/components/brand/PetLogWordmark'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usePetSummaries } from '@/lib/hooks/usePetSummaries'
import { useSettings } from '@/lib/hooks/useSettings'
import { useViewportWidth } from '@/lib/hooks/useSidebar'
import type { VaccinationDueStatus } from '@/lib/rules/types'
import { PETS_PATH, currentScope, petHref, sidebarWidth } from '@/lib/shell'
import { cn } from '@/lib/utils'

/**
 * The Add-pet dialog is a lazy island: the form, the shadcn Dialog and the
 * validation rules must not sit in the eager shell (D8). Opening the button is
 * the only thing that loads it.
 */
const AddPetDialog = lazy(() =>
  import('./AddPetDialog').then((module) => ({ default: module.AddPetDialog })),
)

/** Mirrors --dur-sidebar; the rail layout waits for the width slide to finish. */
const SLIDE_MS = 180

/** The filter is a convenience, not a search screen: show it past 8 pets. */
export const PET_FILTER_THRESHOLD = 8

export interface AppSidebarProps {
  open: boolean
}

/** The row shape the presentational list needs (a subset of the summary row). */
export interface SidebarPet {
  id: string
  name: string
  species: string
  dueStatus: VaccinationDueStatus
  overdueDoses: number
  dueSoonDoses: number
}

/** "2 overdue" / "1 due soon" / "Up to date" — the worst-status line. */
function sidebarStatusText(pet: Pick<SidebarPet, 'overdueDoses' | 'dueSoonDoses'>): string {
  if (pet.overdueDoses > 0) {
    return `${pet.overdueDoses} overdue`
  }
  if (pet.dueSoonDoses > 0) {
    return `${pet.dueSoonDoses} due soon`
  }
  return 'Up to date'
}

function statusDotClass(status: VaccinationDueStatus): string {
  switch (status) {
    case 'overdue':
      return 'bg-status-overdue'
    case 'due_soon':
      return 'bg-status-due-soon'
    case 'up_to_date':
      return 'bg-status-up-to-date'
  }
}

/**
 * The pets column, D1 "Quiet column" (owner decision, 2026-12-02):
 *
 * - 280 px ≥1280 / 248 px on 1024–1279 (the column never auto-collapses at
 *   1024 — that owner fix stays); 24 px gutter, 52 px single-line rows with a
 *   6 px gap, 32 px avatars;
 * - selection is **700 ink + a 2 px accent avatar ring**, hover is **ink + a
 *   1.5 px muted ring** — no row background is filled in any state;
 * - the brand row is mark + wordmark again; the band owns the only toggle;
 * - `sidebar-pet-*`, `sidebar-all-pets`, `sidebar-add-pet` and `aria-current`
 *   are unchanged, and Add pet still scrolls under the last row.
 */
export function AppSidebar({ open }: AppSidebarProps) {
  const { pathname } = useLocation()
  const scope = currentScope(pathname)
  const settings = useSettings()
  const pets = usePetSummaries(settings.dueSoonWindowDays)
  const viewportWidth = useViewportWidth()
  const [query, setQuery] = useState('')
  const [addOpen, setAddOpen] = useState(false)

  // 180 ms slide, then the inner layout switches to the rail's icon-only form:
  // the labels never vanish before the box has moved (t2 behaviour kept).
  const [railContent, setRailContent] = useState(!open)
  useEffect(() => {
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const delay = open || reduced ? 0 : SLIDE_MS
    const timer = setTimeout(() => setRailContent(!open), delay)
    return () => clearTimeout(timer)
  }, [open])
  const rail = railContent

  const visiblePets = useMemo(() => {
    const rows = pets ?? []
    const needle = query.trim().toLowerCase()
    if (needle === '') {
      return rows
    }
    return rows.filter((pet) => pet.name.toLowerCase().includes(needle))
  }, [pets, query])

  const addPet = (
    <button
      type="button"
      data-testid="sidebar-add-pet"
      onClick={() => setAddOpen(true)}
      aria-label="Add pet"
      title="Add pet"
      className={cn(
        'text-muted-foreground hover:text-foreground focus-visible:ring-sidebar-ring inline-flex items-center justify-center gap-2 rounded-lg bg-transparent font-medium transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none',
        rail ? 'size-10 px-0' : 'h-11 w-full justify-start px-3',
      )}
    >
      <Plus aria-hidden="true" className="size-4 shrink-0" />
      {/* MERGE-01: the size sits outside cn() — tailwind-merge would read
          text-small as a colour and drop it beside text-muted-foreground. */}
      {rail ? null : <span className="text-small">Add pet</span>}
    </button>
  )

  return (
    <aside
      id="pets-sidebar"
      data-testid="app-sidebar"
      data-state={open ? 'expanded' : 'collapsed'}
      data-rail={rail ? 'true' : 'false'}
      aria-label="Pets"
      // Literal px, not var(): the width must interpolate for the 180 ms
      // transition (mirrors --sidebar-width / --sidebar-width-rail).
      style={{ width: open ? sidebarWidth(viewportWidth) : 72 }}
      className="border-border bg-sidebar text-sidebar-foreground flex h-svh shrink-0 flex-col overflow-hidden border-r transition-[width] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)] will-change-[width]"
    >
      <div
        className={cn(
          'border-sidebar-border flex h-[var(--header-height)] shrink-0 items-center border-b transition-[height] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)]',
          rail ? 'justify-center px-0' : 'justify-start px-6',
        )}
      >
        <Link
          to="/"
          aria-label="PetLog — Home"
          data-testid="sidebar-brand"
          className={cn(
            'focus-visible:ring-sidebar-ring flex min-w-0 items-center rounded-md focus-visible:ring-2 focus-visible:outline-none',
            rail ? 'size-10 justify-center' : 'gap-2.5',
          )}
        >
          <PetLogMark size={32} className="shrink-0" />
          {rail ? null : <PetLogWordmark className="text-[18px]" />}
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {rail ? null : (
          <div className="px-6 pt-4 pb-1">
            <p className="text-overline text-muted-foreground tracking-[0.16em] uppercase">Pets</p>
          </div>
        )}

        <div className={cn('min-h-0 flex-1 overflow-y-auto', rail ? 'px-4 py-2' : 'px-3 pb-3')}>
          {rail ? (
            <div className="flex flex-col items-center gap-1 pb-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    to={PETS_PATH}
                    data-testid="sidebar-all-pets"
                    aria-label="All pets"
                    className="focus-visible:ring-sidebar-ring text-muted-foreground hover:text-foreground inline-flex size-10 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <LayoutGrid aria-hidden="true" className="size-[18px]" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" align="center">
                  All pets
                </TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <Link
              to={PETS_PATH}
              data-testid="sidebar-all-pets"
              className="group text-small text-muted-foreground hover:text-foreground focus-visible:ring-sidebar-ring flex h-11 items-center gap-2.5 rounded-lg px-3 font-medium transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none"
            >
              <LayoutGrid aria-hidden="true" className="size-[18px] shrink-0" />
              <span className="truncate">All pets</span>
              {pets === undefined ? null : (
                <span className="text-caption ml-auto shrink-0 tabular-nums">{pets.length}</span>
              )}
            </Link>
          )}

          {!rail && (pets?.length ?? 0) > PET_FILTER_THRESHOLD ? (
            <div className="px-3 pb-2">
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter pets"
                aria-label="Filter pets"
                data-testid="sidebar-pet-filter"
                className="h-8"
              />
            </div>
          ) : null}

          <div className={rail ? 'pt-1' : 'pt-4'}>
            <SidebarPetList
              pets={visiblePets}
              loading={pets === undefined}
              query={query}
              rail={rail}
              activePetId={scope.petId}
              section={scope.section}
            />
          </div>

          {/* Owner revision: directly under the last row, inside the scroll
              container — never a pinned footer. */}
          <div className={cn(rail ? 'flex justify-center pb-2' : 'pt-5')}>
            {rail ? (
              <Tooltip>
                <TooltipTrigger asChild>{addPet}</TooltipTrigger>
                <TooltipContent side="right" align="center">
                  Add pet
                </TooltipContent>
              </Tooltip>
            ) : (
              addPet
            )}
          </div>
        </div>
      </div>

      {addOpen ? (
        <Suspense fallback={null}>
          <AddPetDialog onClose={() => setAddOpen(false)} />
        </Suspense>
      ) : null}
    </aside>
  )
}

export interface SidebarPetListProps {
  pets: readonly SidebarPet[]
  loading: boolean
  query: string
  rail: boolean
  activePetId: string | null
  section: ReturnType<typeof currentScope>['section']
}

/**
 * Presentational pet rows. No fixed width, no absolute positioning against the
 * viewport: the same component can be dropped into the 72 px rail or a mobile
 * sheet. Selection is weight + ink (never a fill) plus the avatar ring; the
 * expanded row puts the status at the right edge in tabular figures, and the
 * rail tile carries the same information in its tooltip/accessible name.
 */
export function SidebarPetList({
  pets,
  loading,
  query,
  rail,
  activePetId,
  section,
}: SidebarPetListProps) {
  if (loading) {
    return (
      <div data-testid="sidebar-pets-loading" className="flex flex-col gap-1.5">
        {[0, 1, 2].map((index) => (
          <Skeleton
            key={index}
            className={rail ? 'size-10 rounded-lg' : 'h-[52px] w-full rounded-lg'}
          />
        ))}
      </div>
    )
  }

  if (pets.length === 0) {
    return (
      <div
        data-testid="sidebar-pets-empty"
        className={cn('text-muted-foreground', rail ? 'px-1 pt-2 text-center' : 'px-3 pt-2')}
      >
        <span className="text-caption">
          {query.trim() === '' ? 'No pets yet.' : 'No pets match this filter.'}
        </span>
      </div>
    )
  }

  return (
    <ul
      data-testid="sidebar-pets"
      className={cn('flex flex-col', rail ? 'items-center gap-1' : 'gap-1.5')}
    >
      {pets.map((pet) => {
        const active = pet.id === activePetId
        const href = petHref(pet.id, { section, activePetId })
        const label = `${pet.name} — ${sidebarStatusText(pet)}`
        const avatarRing = cn(
          'ring-offset-sidebar transition-shadow duration-[var(--dur-fast)]',
          'group-hover:ring-[1.5px] group-hover:ring-muted-foreground/50 group-hover:ring-offset-2',
          active && 'ring-2 ring-primary ring-offset-2',
        )
        const row = (
          <Link
            to={href}
            data-testid={`sidebar-pet-${pet.id}`}
            data-active={active}
            data-status={pet.dueStatus}
            aria-current={active ? 'page' : undefined}
            aria-label={rail ? label : undefined}
            title={rail ? label : undefined}
            className={cn(
              'group focus-visible:ring-sidebar-ring focus-visible:ring-2 focus-visible:outline-none',
              'text-muted-foreground transition-colors duration-[var(--dur-fast)] ease-[var(--ease-standard)] hover:text-foreground',
              rail
                ? 'relative flex size-10 items-center justify-center rounded-lg'
                : 'flex h-[52px] w-full items-center gap-3 rounded-lg px-3',
              active && 'text-foreground',
            )}
          >
            <PetAvatar pet={pet} size="sm" className={avatarRing} />
            {rail ? (
              <span
                aria-hidden="true"
                className={cn(
                  'ring-sidebar absolute right-0.5 bottom-0.5 size-[7px] rounded-full ring-2',
                  statusDotClass(pet.dueStatus),
                )}
              />
            ) : (
              <>
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate text-[14.5px] leading-5 font-medium',
                    active && 'font-bold',
                  )}
                >
                  {pet.name}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={cn('size-1.5 shrink-0 rounded-full', statusDotClass(pet.dueStatus))}
                  />
                  <span
                    className={`text-caption ${cn(
                      'text-muted-foreground tabular-nums',
                      active && 'font-medium',
                    )}`}
                  >
                    {sidebarStatusText(pet)}
                  </span>
                </span>
              </>
            )}
          </Link>
        )
        return (
          <li key={pet.id} className={rail ? undefined : 'w-full'}>
            {rail ? (
              <Tooltip>
                <TooltipTrigger asChild>{row}</TooltipTrigger>
                <TooltipContent side="right" align="center">
                  {label}
                </TooltipContent>
              </Tooltip>
            ) : (
              row
            )}
          </li>
        )
      })}
    </ul>
  )
}
