/**
 * Phone Vaccinations list (plan 13 P2, below 768 px).
 *
 * It takes the exact props `VaccinationsTable` takes and renders the same
 * `VaccinationView` array — one card per row, the same shared `DueStatusChip`,
 * and the same one `onManage` callback. No second mapping, no second query:
 * when a field lands in the view model, the card and the table both show it.
 *
 * Sort lives on the cards' own toolbar because the desktop table's sortable
 * column headers are not part of the card layout; picking a column calls the
 * same `onSort`, and the direction control re-runs the active key (the page's
 * reducer flips it, exactly like a second header click).
 */
import { ArrowDown, ArrowUp } from 'lucide-react'

import { DueStatusChip } from '@/components/app/ScheduleChips'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { formatDateKey } from '@/lib/schedule/format'
import type { VaccinationSortKey } from '@/lib/schedule/query'

import type { VaccinationsTableProps } from './VaccinationsTable'

const SORT_LABELS: Record<VaccinationSortKey, string> = {
  pet: 'Pet',
  vaccine: 'Vaccine',
  given: 'Given',
  next: 'Next due',
  status: 'Status',
}

export function VaccinationCards({ views, search, onSort, onManage }: VaccinationsTableProps) {
  return (
    <div data-testid="vaccinations-cards" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-end gap-2">
        <span id="vaccinations-cards-sort-label" className="text-caption text-muted-foreground">
          Sort
        </span>
        <NativeSelect
          aria-labelledby="vaccinations-cards-sort-label"
          data-testid="vaccinations-cards-sort"
          value={search.sort}
          className="[&_select]:h-11"
          onChange={(event) => onSort(event.target.value as VaccinationSortKey)}
        >
          {(Object.keys(SORT_LABELS) as VaccinationSortKey[]).map((key) => (
            <NativeSelectOption key={key} value={key}>
              {SORT_LABELS[key]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="outline"
          className="size-11"
          data-testid="vaccinations-cards-sort-dir"
          aria-label="Reverse sort order"
          onClick={() => onSort(search.sort)}
        >
          {search.dir === 'asc' ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
        </Button>
      </div>

      <ul data-testid="vaccinations-cards-list" className="flex min-w-0 flex-col gap-2">
        {views.map((view) => {
          const dose = view.dose
          return (
            <li key={dose.id} className="min-w-0">
              <button
                type="button"
                data-testid={`vaccination-card-${dose.id}`}
                data-superseded={view.isCurrent ? 'false' : 'true'}
                data-pet-status={view.petStatus}
                data-dose-status={view.dueStatus}
                onClick={() => onManage(view)}
                className="border-border bg-card focus-visible:ring-ring hover:bg-muted/50 flex min-h-[var(--touch-target)] w-full min-w-0 flex-col gap-2 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <span className="flex w-full items-start justify-between gap-3">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-caption text-muted-foreground">{view.petLabel}</span>
                    <span className="text-body text-foreground font-medium">
                      {view.vaccineLabel}
                    </span>
                  </span>
                  <DueStatusChip status={view.chipStatus} doseStatus={view.dueStatus} />
                </span>

                <span className="text-small flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-muted-foreground">Given</span>
                  <span className="tabular-nums">{formatDateKey(dose.vaccinationDate)}</span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    →
                  </span>
                  <span className="text-muted-foreground">Next due</span>
                  <span className="tabular-nums">
                    {dose.nextDueDate === null ? '—' : formatDateKey(dose.nextDueDate)}
                  </span>
                </span>

                <span className="text-caption text-primary">Manage</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
