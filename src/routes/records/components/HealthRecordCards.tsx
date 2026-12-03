/**
 * Phone Health records list (plan 13 P2, below 768 px).
 *
 * Same `RecordRow` array and callbacks as `RecordsTable`; one card per note with
 * the fields the desktop table shows (date, pet, note, diagnosis, treatment,
 * medication, vet). The whole card is the edit entry point — the table's row
 * action — so tapping opens the record sheet with the same `onEdit` callback.
 */
import { ArrowDown, ArrowUp, Pencil } from 'lucide-react'

import { PetAvatar } from '@/components/app/PetAvatar'
import type { RecordsTableProps } from '@/components/app/RecordsTable'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { formatDateKey } from '@/lib/format'
import {
  RECORD_SORT_LABELS,
  defaultDirectionForRecordSort,
  type RecordRow,
  type RecordSortKey,
} from '@/lib/records-table'

const CARD_CLASS =
  'border-border bg-card focus-visible:ring-ring flex min-h-[var(--touch-target)] w-full min-w-0 flex-col gap-2 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none'

interface CardBodyProps {
  row: RecordRow
  onEdit: RecordsTableProps['onEdit']
}

function CardBody({ row, onEdit }: CardBodyProps) {
  const record = row.record
  return (
    <>
      <span className="flex w-full items-start justify-between gap-3">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-caption text-muted-foreground tabular-nums">
            {formatDateKey(row.date)}
          </span>
          <span className="text-body text-foreground font-medium">{row.title}</span>
        </span>
        <span className="text-small flex shrink-0 items-center gap-2">
          <PetAvatar pet={{ name: row.petName, species: row.petSpecies }} />
          <span className="font-medium">{row.petName}</span>
        </span>
      </span>

      {record.diagnosis === null || record.diagnosis === row.title ? null : (
        <span className="text-small text-muted-foreground">{record.diagnosis}</span>
      )}
      {record.prescribedMedication === null ? null : (
        <span className="text-small text-muted-foreground">Rx {record.prescribedMedication}</span>
      )}
      {record.treatment === null ? null : (
        <span className="text-small text-muted-foreground">{record.treatment}</span>
      )}

      <span className="text-small flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="text-muted-foreground">
          Vet <span className="text-foreground">{record.vetName ?? '—'}</span>
        </span>
        {onEdit === undefined ? null : (
          <span className="text-caption text-primary inline-flex items-center gap-1">
            <Pencil aria-hidden="true" className="size-3" />
            Edit
          </span>
        )}
      </span>
    </>
  )
}

export function HealthRecordCards({ rows, query, onSortChange, onEdit }: RecordsTableProps) {
  return (
    <div data-testid="records-cards" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-end gap-2">
        <span id="records-cards-sort-label" className="text-caption text-muted-foreground">
          Sort
        </span>
        <NativeSelect
          aria-labelledby="records-cards-sort-label"
          data-testid="records-cards-sort"
          value={query.sort}
          className="[&_select]:h-11"
          onChange={(event) => {
            const sort = event.target.value as RecordSortKey
            onSortChange(sort, defaultDirectionForRecordSort(sort))
          }}
        >
          {(Object.keys(RECORD_SORT_LABELS) as RecordSortKey[]).map((key) => (
            <NativeSelectOption key={key} value={key}>
              {RECORD_SORT_LABELS[key]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="outline"
          className="size-11"
          data-testid="records-cards-sort-dir"
          aria-label="Reverse sort order"
          onClick={() => onSortChange(query.sort, query.dir === 'asc' ? 'desc' : 'asc')}
        >
          {query.dir === 'asc' ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
        </Button>
      </div>

      <ul data-testid="records-cards-list" className="flex min-w-0 flex-col gap-2">
        {rows.map((row) => (
          <li key={row.id} className="min-w-0">
            {onEdit === undefined ? (
              <div data-testid={`record-card-${row.id}`} className={CARD_CLASS}>
                <CardBody row={row} onEdit={onEdit} />
              </div>
            ) : (
              <button
                type="button"
                data-testid={`record-card-${row.id}`}
                onClick={() => onEdit(row.record)}
                className={`${CARD_CLASS} hover:bg-muted/50`}
              >
                <CardBody row={row} onEdit={onEdit} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
