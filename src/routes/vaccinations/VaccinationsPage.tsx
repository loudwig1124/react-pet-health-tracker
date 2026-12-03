import { Plus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { EmptyState } from '@/components/app/EmptyState'
import { LegacyPetNotice } from '@/components/app/LegacyPetNotice'
import { PageHead } from '@/components/layout/PageToolbar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { useAnnouncement } from '@/lib/hooks/useAnnouncement'
import { useCreateIntent } from '@/lib/hooks/useCreateIntent'
import { useIsMobile } from '@/lib/hooks/useIsMobile'
import { VACCINATION_DUE_STATUS_LABELS } from '@/lib/rules/constants'
import type { Vaccination, VaccinationDueStatus } from '@/lib/rules/types'
import {
  defaultVaccinationDirection,
  parseVaccinationSearch,
  serializeVaccinationSearch,
  type VaccinationSearch,
  type VaccinationSortKey,
} from '@/lib/schedule/query'
import {
  filterVaccinationViews,
  sortVaccinationViews,
  summarizeVaccinationViews,
  toVaccinationViews,
  vaccineFilterOptions,
  vaccinationSortChange,
  type VaccinationView,
} from '@/lib/schedule/vaccinations'
import { sectionLabel } from '@/lib/shell'
import {
  showVaccinationCreatedToast,
  showVaccinationDeletedToast,
  showVaccinationUpdatedToast,
} from '@/lib/vaccination-actions'

import { VaccinationActionsDialog } from './components/VaccinationActionsDialog'
import { VaccinationCards } from './components/VaccinationCards'
import { VaccinationDialog } from './components/VaccinationDialog'
import { VaccinationsTable } from './components/VaccinationsTable'
import { useVaccinationsData } from './useVaccinationsData'

function TableSkeleton() {
  return (
    <div
      data-testid="vaccinations-loading"
      className="border-border bg-card overflow-hidden rounded-xl border"
    >
      <Skeleton className="border-border h-11 rounded-none border-b" />
      {[0, 1, 2, 3, 4].map((index) => (
        <Skeleton key={index} className="border-border h-11 rounded-none border-b last:border-0" />
      ))}
    </div>
  )
}

/**
 * `/vaccinations` — every dose in the household with its due status, filters and
 * sort in the URL (03 §2, F5/F6). The status filter uses the pet status from R1
 * (newest dose per vaccine), so a re-vaccinated pet leaves the overdue view even
 * though its old rows are still listed as history.
 *
 * Passing `petId` renders the scoped route: the pet is fixed by the path. The
 * household list has no pet filter and a legacy `?pet=` is ignored — the path
 * is the only pet scope (decision A, T6-01).
 */
export interface VaccinationsPageProps {
  /** Set by `/pets/:petId/vaccinations`: the path is the scope. */
  petId?: string
}

export function VaccinationsPage({ petId }: VaccinationsPageProps = {}) {
  const fixedPetId = petId ?? null
  const isMobile = useIsMobile()
  const { state, settings, today, retry } = useVaccinationsData()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = useMemo(() => parseVaccinationSearch(searchParams), [searchParams])
  const { message, announce } = useAnnouncement()
  const [dialog, setDialog] = useState<{
    open: boolean
    petId: string | null
    /** The dose being corrected; null when adding a new one. */
    editing: Vaccination | null
  }>({ open: false, petId: null, editing: null })
  /** The row whose Manage dialog is open; the row actions live there. */
  const [managingId, setManagingId] = useState<string | null>(null)

  // The palette's "Add vaccination" create command lands here (?new=1),
  // prefilled from the path's pet (or the first pet on the household route).
  useCreateIntent(
    () => setDialog({ open: true, petId: fixedPetId, editing: null }),
    state.kind === 'ready' && (state.data.pets.length > 0 || fixedPetId !== null),
  )

  const updateSearch = useCallback(
    (patch: Partial<VaccinationSearch>) => {
      setSearchParams(serializeVaccinationSearch({ ...search, ...patch }))
    },
    [search, setSearchParams],
  )

  const data = state.kind === 'ready' ? state.data : null
  const pets = data?.pets ?? []

  const views = useMemo<VaccinationView[]>(() => {
    if (data === null) {
      return []
    }
    return toVaccinationViews(data.doses, data.pets, today, settings.dueSoonWindowDays)
  }, [data, today, settings.dueSoonWindowDays])

  const filteredViews = useMemo(
    () =>
      sortVaccinationViews(
        filterVaccinationViews(views, search, fixedPetId),
        search.sort,
        search.dir,
      ),
    [views, search, fixedPetId],
  )

  // The Manage dialog follows the live row: if a filter stops showing the
  // dose, the dialog closes rather than describing a row that is gone.
  const managedView = useMemo(
    () =>
      managingId === null
        ? null
        : (filteredViews.find((view) => view.dose.id === managingId) ?? null),
    [filteredViews, managingId],
  )

  const vaccineOptions = useMemo(() => vaccineFilterOptions(views), [views])
  // The scoped page describes its pet, not the household: the summary counts
  // only that pet's doses, and "no doses" means none for this pet.
  const scopeViews = useMemo(() => {
    if (data === null || fixedPetId === null) {
      return views
    }
    return filterVaccinationViews(views, { status: null, vaccineKey: null }, fixedPetId)
  }, [data, fixedPetId, views])
  const summary = useMemo(() => summarizeVaccinationViews(scopeViews), [scopeViews])
  const filtersActive = search.status !== null || search.vaccineKey !== null
  const unknownPet =
    fixedPetId !== null && data !== null && !pets.some((pet) => pet.id === fixedPetId)

  const clearFilters = useCallback(() => {
    setSearchParams(
      serializeVaccinationSearch({
        ...search,
        status: null,
        vaccineKey: null,
      }),
    )
  }, [search, setSearchParams])

  const handleSort = useCallback(
    (sort: VaccinationSortKey) => {
      const change = vaccinationSortChange(
        search.sort,
        search.dir,
        sort,
        defaultVaccinationDirection(sort),
      )
      updateSearch(change)
    },
    [search.dir, search.sort, updateSearch],
  )

  function openDialog(petId: string | null): void {
    setDialog({ open: true, petId, editing: null })
  }

  /** The one row action opens the dose actions dialog (Appointments pattern). */
  function openManage(view: VaccinationView): void {
    setManagingId(view.dose.id)
  }

  /** Edit this dose: hand the stored row to the existing edit form (with Delete). */
  function editFromManage(dose: Vaccination): void {
    setManagingId(null)
    setDialog({ open: true, petId: dose.petId, editing: dose })
  }

  /** Add a dose for the row's pet: the existing add form, preselected. */
  function addFromManage(petId: string): void {
    setManagingId(null)
    setDialog({ open: true, petId, editing: null })
  }

  const editingDose = dialog.editing

  function handleSaved(dose: Vaccination): void {
    const petName = pets.find((pet) => pet.id === dose.petId)?.name ?? 'the pet'
    if (editingDose === null) {
      announce(`Vaccination added for ${petName}.`)
      showVaccinationCreatedToast(dose, petName)
      return
    }
    announce(`Vaccination updated for ${petName}.`)
    showVaccinationUpdatedToast(dose, petName)
  }

  function handleDeleted(dose: Vaccination): void {
    announce('Vaccination deleted.')
    showVaccinationDeletedToast(dose)
  }

  const defaultDialogPet = dialog.petId ?? fixedPetId ?? pets[0]?.id ?? null

  // Plan 09 §Meta: scope + amount only — the h1 names the section and the band
  // breadcrumb names the pet, so neither is repeated here. The count that used
  // to float at the far right of the filter row lives in this line now.
  const meta =
    data === null ? null : (
      <span data-testid="vaccinations-count">
        {filtersActive
          ? `${filteredViews.length} of ${summary.doses} ${summary.doses === 1 ? 'dose' : 'doses'}`
          : `${summary.doses} ${summary.doses === 1 ? 'dose' : 'doses'}`}
        {summary.overdue > 0 ? ` · ${summary.overdue} overdue` : ''}
      </span>
    )

  return (
    <div
      className="flex flex-col gap-[var(--section-gap)]"
      data-testid={fixedPetId === null ? undefined : 'pet-section-vaccinations'}
      data-pet-section={fixedPetId === null ? undefined : 'vaccinations'}
    >
      {/*
       * Head + secondary row carry the approved V1 mockup spacing (plan 09
       * revised): the head starts on the 24 px gutter 24 px below the band, the
       * filter row follows it 24 px later, re-anchored to the same gutter with
       * no count fragment on the right.
       */}
      <div className="flex flex-col gap-6">
        <PageHead
          title={sectionLabel('vaccinations')}
          meta={meta}
          actions={
            <Button
              type="button"
              data-testid="vaccination-add"
              onClick={() => openDialog(fixedPetId)}
            >
              <Plus aria-hidden="true" />
              Add vaccination
            </Button>
          }
        />

        <LegacyPetNotice />

        <p
          role="status"
          aria-live="polite"
          data-testid="vaccinations-announcement"
          className={message === null ? 'sr-only' : 'text-small text-status-up-to-date'}
        >
          {message}
        </p>

        <div data-testid="page-secondary" className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <Label
              htmlFor="vaccinations-filter-status"
              className="text-caption text-muted-foreground"
            >
              Status
            </Label>
            <NativeSelect
              id="vaccinations-filter-status"
              data-testid="vaccinations-filter-status"
              value={search.status ?? 'all'}
              onChange={(event) => {
                const value = event.target.value
                updateSearch({
                  status: value === 'all' ? null : (value as VaccinationDueStatus),
                })
              }}
            >
              <NativeSelectOption value="all">All statuses</NativeSelectOption>
              <NativeSelectOption value="overdue">
                {VACCINATION_DUE_STATUS_LABELS.overdue}
              </NativeSelectOption>
              <NativeSelectOption value="due_soon">
                {VACCINATION_DUE_STATUS_LABELS.due_soon}
              </NativeSelectOption>
              <NativeSelectOption value="up_to_date">
                {VACCINATION_DUE_STATUS_LABELS.up_to_date}
              </NativeSelectOption>
            </NativeSelect>
          </div>

          <div className="flex flex-col gap-1">
            <Label
              htmlFor="vaccinations-filter-vaccine"
              className="text-caption text-muted-foreground"
            >
              Vaccine
            </Label>
            <NativeSelect
              id="vaccinations-filter-vaccine"
              data-testid="vaccinations-filter-vaccine"
              value={search.vaccineKey ?? 'all'}
              onChange={(event) => {
                const value = event.target.value
                updateSearch({ vaccineKey: value === 'all' ? null : value })
              }}
            >
              <NativeSelectOption value="all">All vaccines</NativeSelectOption>
              {vaccineOptions.map((option) => (
                <NativeSelectOption key={option.key} value={option.key}>
                  {option.label}
                </NativeSelectOption>
              ))}
              {search.vaccineKey !== null &&
              !vaccineOptions.some((option) => option.key === search.vaccineKey) ? (
                <NativeSelectOption value={search.vaccineKey}>Unknown vaccine</NativeSelectOption>
              ) : null}
            </NativeSelect>
          </div>

          {filtersActive ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-testid="vaccinations-clear-filters"
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {state.kind === 'loading' ? <TableSkeleton /> : null}

      {state.kind === 'error' ? (
        <div
          data-testid="vaccinations-error"
          role="alert"
          className="border-status-overdue/30 bg-status-overdue-soft text-status-overdue rounded-xl border p-4"
        >
          <p className="text-body font-medium">Could not load the vaccinations.</p>
          <p className="text-small mt-1">{state.message}</p>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={retry}>
            Retry
          </Button>
        </div>
      ) : null}

      {state.kind === 'ready' && pets.length === 0 ? (
        <EmptyState
          testId="vaccinations-empty"
          title="No pets yet"
          description="Add a pet before recording a vaccination."
          action={
            <Button asChild>
              <Link to="/pets">Add a pet</Link>
            </Button>
          }
        />
      ) : null}

      {state.kind === 'ready' && pets.length > 0 && scopeViews.length === 0 ? (
        <EmptyState
          testId="vaccinations-empty"
          title="No vaccinations recorded yet"
          description="Add the first dose and its next-due date."
          action={
            <Button type="button" onClick={() => openDialog(fixedPetId)}>
              <Plus aria-hidden="true" />
              Add vaccination
            </Button>
          }
        />
      ) : null}

      {state.kind === 'ready' && views.length > 0 && filteredViews.length === 0 ? (
        <EmptyState
          testId="vaccinations-filter-empty"
          title={unknownPet ? 'This pet is not in the household' : 'Nothing for this filter'}
          description={
            unknownPet
              ? 'The pet in this link no longer exists.'
              : `No doses match${search.status === null ? '' : ` a ${VACCINATION_DUE_STATUS_LABELS[search.status].toLowerCase()} pet`}${
                  search.vaccineKey === null ? '' : ' for this vaccine'
                }.`
          }
          action={
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : null}

      {state.kind === 'ready' && filteredViews.length > 0 ? (
        isMobile ? (
          <VaccinationCards
            views={filteredViews}
            search={search}
            onSort={handleSort}
            onManage={openManage}
          />
        ) : (
          <VaccinationsTable
            views={filteredViews}
            search={search}
            onSort={handleSort}
            onManage={openManage}
          />
        )
      ) : null}

      {managedView === null ? null : (
        <VaccinationActionsDialog
          view={managedView}
          open
          onOpenChange={(open) => {
            if (!open) {
              setManagingId(null)
            }
          }}
          onEdit={editFromManage}
          onAddDose={addFromManage}
        />
      )}

      {dialog.open ? (
        <VaccinationDialog
          open
          onOpenChange={(open) =>
            setDialog((current) => ({ ...current, open, editing: open ? current.editing : null }))
          }
          pets={pets}
          vaccineTypes={data?.vaccineTypes ?? []}
          defaultPetId={defaultDialogPet}
          today={today}
          initial={dialog.editing}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  )
}
