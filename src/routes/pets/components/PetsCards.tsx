/**
 * Phone Pets list (plan 13, below 768 px).
 *
 * Plan 13's card table lists Pets alongside the three section tables: avatar ·
 * name · species · status, with the row's edit/delete actions inside the card
 * so they are reachable without sideways scrolling (t27 F1 measured the desktop
 * table's Edit/Delete at x 609–669 — off a 390 px screen).
 *
 * It takes the same props `PetsTable` takes and renders the same `PetTableRow`
 * array, so a field that lands in the row model shows up in both frames or
 * neither. The sort lives on the cards' own toolbar because the desktop table's
 * sortable column headers are not part of a card layout; picking a key calls the
 * same `onSortChange`, and the direction button flips the active key.
 *
 * The identity area is the tap target (it is the only link); edit and delete are
 * sibling buttons with the same `pet-edit-*` / `pet-delete-*` test ids the table
 * uses, so "the row's actions" means one thing in both frames.
 */
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router'

import { DueBadge } from '@/components/app/DueBadge'
import { PetAvatar } from '@/components/app/PetAvatar'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import {
  PET_SORT_KEYS,
  PET_SORT_LABELS,
  type PetSortKey,
  type PetTableQuery,
  type PetTableRow,
  type SortDirection,
} from '@/lib/pets-table'
import type { Pet } from '@/lib/rules/types'

export interface PetsCardsProps {
  rows: readonly PetTableRow[]
  query: PetTableQuery
  onSortChange: (sort: PetSortKey, dir: SortDirection) => void
  onEdit: (pet: Pet) => void
  onDelete: (pet: Pet) => void
}

export function PetsCards({ rows, query, onSortChange, onEdit, onDelete }: PetsCardsProps) {
  return (
    <div data-testid="pets-cards" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-end gap-2">
        <span id="pets-cards-sort-label" className="text-caption text-muted-foreground">
          Sort
        </span>
        <NativeSelect
          aria-labelledby="pets-cards-sort-label"
          data-testid="pets-cards-sort"
          value={query.sort}
          onChange={(event) => onSortChange(event.target.value as PetSortKey, query.dir)}
        >
          {PET_SORT_KEYS.map((key) => (
            <NativeSelectOption key={key} value={key}>
              {PET_SORT_LABELS[key]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="outline"
          className="size-11"
          data-testid="pets-cards-sort-dir"
          aria-label="Reverse sort order"
          onClick={() => onSortChange(query.sort, query.dir === 'asc' ? 'desc' : 'asc')}
        >
          {query.dir === 'asc' ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
        </Button>
      </div>

      <ul data-testid="pets-cards-list" className="flex min-w-0 flex-col gap-2">
        {rows.map((row) => (
          <li
            key={row.id}
            data-testid={`pet-card-${row.id}`}
            data-status={row.dueStatus}
            className="border-border bg-card flex min-h-[var(--touch-target)] min-w-0 items-stretch gap-1 rounded-xl border p-1.5"
          >
            <Link
              to={`/pets/${row.id}`}
              data-testid={`pet-card-open-${row.id}`}
              className="focus-visible:ring-ring hover:bg-muted/50 flex min-h-[var(--touch-target)] min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <PetAvatar pet={row.pet} size="md" />
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <span className="text-body text-foreground w-full truncate font-medium">
                  {row.name}
                </span>
                <span className="text-caption text-muted-foreground w-full truncate">
                  {row.speciesLine}
                </span>
                <DueBadge status={row.dueStatus} detail={row.dueDetail} />
              </span>
            </Link>

            <span className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${row.name}`}
                title={`Edit ${row.name}`}
                data-testid={`pet-edit-${row.id}`}
                onClick={() => onEdit(row.pet)}
              >
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${row.name}`}
                title={`Delete ${row.name}`}
                data-testid={`pet-delete-${row.id}`}
                onClick={() => onDelete(row.pet)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
