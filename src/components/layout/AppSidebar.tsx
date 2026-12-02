import { LayoutGrid, PanelLeft, Plus } from 'lucide-react'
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
import type { VaccinationDueStatus } from '@/lib/rules/types'
import { PETS_PATH, currentScope, petHref } from '@/lib/shell'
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
  onToggle: () => void
  /** False when the rail is forced (<1024): there is nothing to expand to. */
  showToggle: boolean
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
 * The pets sidebar (07 §3.1): one messenger-style row per pet with its
 * R1/R4 worst status, the All-pets link, a filter past 8 pets and an Add pet
 * action that sits **under the last row and scrolls with the list** (owner
 * revision), so a long list can always reach it and the collapsed rail keeps a
 * 40 px tile. The brand row is one link home — mark + wordmark expanded, the
 * mark alone in the rail. Profile lives in the top nav.
 */
export function AppSidebar({ open, onToggle, showToggle }: AppSidebarProps) {
  const { pathname } = useLocation()
  const scope = currentScope(pathname)
  const settings = useSettings()
  const pets = usePetSummaries(settings.dueSoonWindowDays)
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
        'text-small border-border text-foreground hover:bg-sidebar-accent focus-visible:ring-sidebar-ring inline-flex items-center justify-center gap-1.5 rounded-[var(--radius)] border bg-transparent font-medium transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none',
        rail ? 'size-10 px-0' : 'h-9 w-full',
      )}
    >
      <Plus aria-hidden="true" className="size-4" />
      {rail ? null : <span>Add pet</span>}
    </button>
  )

  return (
    <aside
      data-testid="app-sidebar"
      data-state={open ? 'expanded' : 'collapsed'}
      data-rail={rail ? 'true' : 'false'}
      aria-label="Pets"
      // Literal px, not var(): the width must interpolate for the 180 ms
      // transition (mirrors --sidebar-width / --sidebar-width-rail).
      style={{ width: open ? 240 : 72 }}
      className="border-border bg-sidebar text-sidebar-foreground flex h-svh shrink-0 flex-col overflow-hidden border-r transition-[width] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)] will-change-[width]"
    >
      <div
        className={cn(
          'border-sidebar-border flex h-[var(--header-height)] shrink-0 items-center border-b transition-[height] duration-[var(--dur-sidebar)] ease-[var(--ease-standard)]',
          rail ? 'justify-start px-4' : 'justify-between gap-2 px-4',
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
          {rail ? null : <PetLogWordmark className="text-[17px]" />}
        </Link>
        {rail ? null : showToggle ? (
          <button
            type="button"
            aria-label="Collapse sidebar"
            aria-pressed={open}
            title="Collapse sidebar"
            onClick={onToggle}
            data-testid="sidebar-toggle"
            className="hover:bg-sidebar-accent focus-visible:ring-sidebar-ring inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius)] transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none"
          >
            <PanelLeft aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {rail ? null : (
          <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
            <p className="text-overline text-muted-foreground tracking-[0.14em] uppercase">Pets</p>
            <Link
              to={PETS_PATH}
              data-testid="sidebar-all-pets"
              className="text-caption text-muted-foreground hover:text-foreground focus-visible:ring-sidebar-ring rounded-sm focus-visible:ring-2 focus-visible:outline-none"
            >
              All pets
            </Link>
          </div>
        )}

        {!rail && (pets?.length ?? 0) > PET_FILTER_THRESHOLD ? (
          <div className="px-4 pb-2">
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

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-1">
          {rail ? (
            <div className="flex flex-col items-center gap-1 pb-2">
              {showToggle ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="Expand sidebar"
                      aria-pressed={open}
                      title="Expand sidebar"
                      onClick={onToggle}
                      data-testid="sidebar-toggle"
                      className="hover:bg-sidebar-accent focus-visible:ring-sidebar-ring inline-flex size-10 items-center justify-center rounded-lg transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none"
                    >
                      <PanelLeft aria-hidden="true" className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" align="center">
                    Expand sidebar
                  </TooltipContent>
                </Tooltip>
              ) : null}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    to={PETS_PATH}
                    data-testid="sidebar-all-pets"
                    aria-label="All pets"
                    className="hover:bg-sidebar-accent focus-visible:ring-sidebar-ring text-sidebar-foreground/85 inline-flex size-10 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <LayoutGrid aria-hidden="true" className="size-4" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" align="center">
                  All pets
                </TooltipContent>
              </Tooltip>
            </div>
          ) : null}

          <SidebarPetList
            pets={visiblePets}
            loading={pets === undefined}
            query={query}
            rail={rail}
            activePetId={scope.petId}
            section={scope.section}
          />

          {/* Owner revision: directly under the last row, inside the scroll
              container — never a pinned footer. */}
          <div className={cn('pt-2', rail ? 'flex justify-center pb-3' : 'pb-3')}>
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
 * sheet. Each expanded row carries the R1/R4 worst-status line and dot; the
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
      <div data-testid="sidebar-pets-loading" className="flex flex-col gap-1">
        {[0, 1, 2].map((index) => (
          <Skeleton
            key={index}
            className={rail ? 'size-10 rounded-lg' : 'h-12 w-full rounded-md'}
          />
        ))}
      </div>
    )
  }

  if (pets.length === 0) {
    return (
      <div
        data-testid="sidebar-pets-empty"
        className={cn(
          'text-caption text-muted-foreground',
          rail ? 'px-1 pt-2 text-center' : 'px-1 pt-2',
        )}
      >
        {query.trim() === '' ? 'No pets yet.' : 'No pets match this filter.'}
      </div>
    )
  }

  return (
    <ul data-testid="sidebar-pets" className={cn('flex flex-col gap-1', rail && 'items-center')}>
      {pets.map((pet) => {
        const active = pet.id === activePetId
        const href = petHref(pet.id, { section, activePetId })
        const label = `${pet.name} — ${sidebarStatusText(pet)}`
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
              'app-nav-item group text-sidebar-foreground/85 flex items-center gap-2.5 transition-colors duration-[var(--dur-fast)] ease-[var(--ease-standard)]',
              'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              'focus-visible:ring-sidebar-ring focus-visible:ring-2 focus-visible:outline-none',
              rail
                ? 'size-10 justify-center rounded-lg'
                : 'text-small min-h-12 w-full rounded-md px-2 py-1.5',
              active && 'bg-sidebar-accent text-sidebar-accent-foreground',
            )}
          >
            <PetAvatar pet={pet} size={rail ? 'md' : 'sm'} />
            {rail ? null : (
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate font-medium">{pet.name}</span>
                <span className="text-caption text-muted-foreground flex min-w-0 items-center gap-1">
                  <span
                    aria-hidden="true"
                    className={cn('size-1.5 shrink-0 rounded-full', statusDotClass(pet.dueStatus))}
                  />
                  <span className="truncate">{sidebarStatusText(pet)}</span>
                </span>
              </span>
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
