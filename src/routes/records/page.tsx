/**
 * `/records` — the household clinical history, newest first (03 §2–§3, 06 M2).
 *
 * Append-only by construction (R5): the only write affordance is "Add record";
 * there is no edit or delete path in this page or its table. Sort and filters
 * live in the URL (05 F6), and the list itself is a plain sorted table — no
 * TanStack in this route chunk (04 §2.2).
 *
 * Passing `petId` renders the scoped route: the path fixes the pet. The
 * household list has no pet filter (the path is the only pet scope), so a
 * legacy `?pet=` is ignored (decision A, T6-01).
 */
import { FileHeart, Plus, Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { EmptyState } from '@/components/app/EmptyState'
import { HealthRecordDialog } from '@/components/app/HealthRecordDialog'
import { LegacyPetNotice } from '@/components/app/LegacyPetNotice'
import { ListErrorState, TableSkeleton } from '@/components/app/ListStates'
import { RecordsTable } from '@/components/app/RecordsTable'
import { PageHead } from '@/components/layout/PageToolbar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  appendHealthRecord,
  deleteHealthRecord,
  updateHealthRecord,
} from '@/lib/db/repositories/health-records'
import { useCreateIntent } from '@/lib/hooks/useCreateIntent'
import { useIsMobile } from '@/lib/hooks/useIsMobile'
import { useRecordsPageData } from '@/lib/hooks/useRecordsPageData'
import {
  filterRecordRows,
  normalizeRecordsTableQuery,
  parseRecordsTableQuery,
  serializeRecordsTableQuery,
  type RecordsTableQuery,
  type RecordSortKey,
  type SortDirection,
} from '@/lib/records-table'
import type { HealthRecord } from '@/lib/rules/types'
import { sectionLabel } from '@/lib/shell'

import { HealthRecordCards } from './components/HealthRecordCards'

function pluralNotes(count: number): string {
  return `${count} ${count === 1 ? 'note' : 'notes'}`
}

function pluralPets(count: number): string {
  return `${count} ${count === 1 ? 'pet' : 'pets'}`
}

export interface RecordsPageProps {
  /** Set by `/pets/:petId/records`: the path is the scope. */
  petId?: string
}

export function RecordsPage({ petId }: RecordsPageProps = {}) {
  const fixedPetId = petId ?? null
  const isMobile = useIsMobile()
  const live = useRecordsPageData()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = useMemo(() => parseRecordsTableQuery(searchParams), [searchParams])
  const [adding, setAdding] = useState(false)
  // The note being corrected, or null when adding a new one.
  const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null)

  const updateQuery = useCallback(
    (patch: Partial<RecordsTableQuery>, options: { replace?: boolean } = {}) => {
      const next = normalizeRecordsTableQuery({ ...query, ...patch })
      setSearchParams(serializeRecordsTableQuery(next), { replace: options.replace ?? true })
    },
    [query, setSearchParams],
  )

  const data = live.status === 'ready' ? live.data : null
  // The path is the only pet scope; the household view has no pet filter.
  const scopedRows =
    data === null
      ? []
      : fixedPetId === null
        ? data.rows
        : data.rows.filter((row) => row.petId === fixedPetId)
  const filteredRows = filterRecordRows(scopedRows, query)
  const hasPets = data !== null && data.pets.length > 0
  const hasRecords = scopedRows.length > 0
  const filtersActive = query.q.trim() !== ''
  const defaultPetId = fixedPetId

  // Plan 09 §Meta: notes + (household only) pets — the h1 names the section and
  // the band breadcrumb names the pet. The old separate count line is gone.
  const meta =
    data === null ? null : (
      <span data-testid="records-count">
        {filtersActive
          ? `${filteredRows.length} of ${pluralNotes(scopedRows.length)}`
          : pluralNotes(scopedRows.length)}
        {fixedPetId === null ? ` · ${pluralPets(data.pets.length)}` : ''}
      </span>
    )

  const openAdd = (): void => setAdding(true)

  // The palette's "Add record" create command lands here. Needs a pet.
  useCreateIntent(() => {
    if (hasPets) {
      setAdding(true)
    }
  }, live.status === 'ready')

  return (
    <section
      className="flex flex-col gap-[var(--section-gap)]"
      data-testid={fixedPetId === null ? 'records-page' : 'pet-section-records'}
      data-pet-section={fixedPetId === null ? undefined : 'records'}
    >
      {/* Head + search card carry the approved V1 mockup spacing (plan 09
       * revised): 8 px title→meta inside the head, 24 px head→search card. */}
      <div className="flex flex-col gap-6">
        <PageHead
          title={sectionLabel('records')}
          meta={meta}
          actions={
            <Button
              type="button"
              data-testid="record-add"
              disabled={live.status !== 'ready' || !hasPets}
              onClick={openAdd}
            >
              <Plus aria-hidden="true" />
              Add record
            </Button>
          }
        />

        <LegacyPetNotice />

        {hasRecords ? (
          <div
            data-testid="page-secondary"
            className="border-border bg-card flex flex-wrap items-end gap-3 rounded-xl border p-3"
          >
            <div className="flex min-w-[220px] flex-1 flex-col gap-1">
              <label htmlFor="records-search" className="text-caption text-muted-foreground">
                Search records
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
                />
                <Input
                  id="records-search"
                  type="search"
                  value={query.q}
                  placeholder="Condition, diagnosis, treatment, vet or pet"
                  className="pl-8"
                  onChange={(event) => updateQuery({ q: event.target.value })}
                />
              </div>
            </div>

            {filtersActive ? (
              <Button
                type="button"
                variant="outline"
                data-testid="records-clear-filters"
                onClick={() => updateQuery({ q: '' })}
              >
                Clear filters
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {live.status === 'loading' ? <TableSkeleton testId="records-loading" columns={6} /> : null}

      {live.status === 'error' ? (
        <ListErrorState what="the clinical records" error={live.error} onRetry={live.retry} />
      ) : null}

      {data !== null && !hasPets ? (
        <EmptyState
          testId="records-empty"
          icon={<FileHeart aria-hidden="true" />}
          title="No pets yet"
          description="Clinical notes belong to a pet. Add a pet first, then record its visits and conditions here."
          action={
            <Button asChild>
              <Link to="/pets">
                <Plus aria-hidden="true" />
                Go to Pets
              </Link>
            </Button>
          }
        />
      ) : null}

      {data !== null && hasPets && !hasRecords ? (
        <EmptyState
          testId="records-empty"
          icon={<FileHeart aria-hidden="true" />}
          title="No clinical notes yet"
          description="Notes are permanent once added: they can be read here but never edited or deleted."
          action={
            <Button type="button" data-testid="records-empty-add" onClick={openAdd}>
              <Plus aria-hidden="true" />
              Add record
            </Button>
          }
        />
      ) : null}

      {data !== null && hasRecords && filteredRows.length === 0 ? (
        <EmptyState
          testId="records-filter-empty"
          title="Nothing matches these filters"
          description="No clinical note matches the current search. The household still has notes."
          action={
            <Button
              type="button"
              variant="outline"
              data-testid="records-filter-empty-clear"
              onClick={() => updateQuery({ q: '' })}
            >
              Clear filters
            </Button>
          }
        />
      ) : null}

      {data !== null && hasRecords && filteredRows.length > 0 ? (
        isMobile ? (
          <HealthRecordCards
            rows={filteredRows}
            query={query}
            onSortChange={(sort: RecordSortKey, dir: SortDirection) =>
              updateQuery({ sort, dir }, { replace: false })
            }
            onEdit={(record) => setEditingRecord(record)}
          />
        ) : (
          <RecordsTable
            rows={filteredRows}
            query={query}
            onSortChange={(sort: RecordSortKey, dir: SortDirection) =>
              updateQuery({ sort, dir }, { replace: false })
            }
            onEdit={(record) => setEditingRecord(record)}
          />
        )
      ) : null}

      {adding && data !== null ? (
        <HealthRecordDialog
          pets={data.pets}
          defaultPetId={defaultPetId}
          today={data.today}
          onClose={() => setAdding(false)}
          onSubmit={async (draft) => {
            await appendHealthRecord(draft)
          }}
        />
      ) : null}

      {editingRecord !== null && data !== null ? (
        <HealthRecordDialog
          pets={data.pets}
          today={data.today}
          initial={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSubmit={async (draft) => {
            await updateHealthRecord(editingRecord.id, draft)
          }}
          onDelete={async () => {
            await deleteHealthRecord(editingRecord.id)
          }}
        />
      ) : null}
    </section>
  )
}
