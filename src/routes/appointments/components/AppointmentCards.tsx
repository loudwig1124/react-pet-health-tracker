/**
 * Phone Appointments list (plan 13 P2, below 768 px).
 *
 * Same `AppointmentView` array and callbacks as `AppointmentTable`: one card per
 * visit, the same shared `AppointmentStatusChip`, and the same rule that only a
 * scheduled visit is actionable (terminal states are immutable — R3). The
 * terminal fact reuses the shared `terminalSummary`, so the card can never
 * invent a closing state the dialog/table does not know.
 */
import { ArrowDown, ArrowUp } from 'lucide-react'
import type { ReactNode } from 'react'

import { AppointmentStatusChip } from '@/components/app/ScheduleChips'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import type { AppointmentView } from '@/lib/schedule/appointments'
import { terminalSummary } from '@/lib/schedule/appointments'
import { formatDateTime } from '@/lib/schedule/format'
import type { AppointmentSortKey } from '@/lib/schedule/query'

import type { AppointmentTableProps } from './AppointmentTable'

const SORT_LABELS: Record<AppointmentSortKey, string> = {
  when: 'When',
  pet: 'Pet',
  clinic: 'Clinic',
  status: 'Status',
}

const CARD_CLASS =
  'border-border bg-card focus-visible:ring-ring flex min-h-[var(--touch-target)] w-full min-w-0 flex-col gap-2 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none'

interface CardBodyProps {
  view: AppointmentView
  detail: string | null
}

function CardBody({ view, detail }: CardBodyProps) {
  const appointment = view.appointment
  return (
    <>
      <span className="flex w-full items-start justify-between gap-3">
        <span className="flex min-w-0 flex-col gap-0.5">
          <time dateTime={appointment.scheduledAt} className="text-small tabular-nums">
            {formatDateTime(appointment.scheduledAt)}
          </time>
          <span className="text-body text-foreground font-medium">{appointment.purpose}</span>
        </span>
        <AppointmentStatusChip status={appointment.status} />
      </span>

      <span className="text-small text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span>{view.petLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{appointment.clinicName}</span>
      </span>

      {detail === null ? null : (
        <span className="text-caption text-muted-foreground">{detail}</span>
      )}
    </>
  )
}

export function AppointmentCards({
  views,
  sort,
  direction,
  onSort,
  onManage,
  emptyContent,
}: AppointmentTableProps) {
  return (
    <div data-testid="appointments-cards" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-end gap-2">
        <span id="appointments-cards-sort-label" className="text-caption text-muted-foreground">
          Sort
        </span>
        <NativeSelect
          aria-labelledby="appointments-cards-sort-label"
          data-testid="appointments-cards-sort"
          value={sort}
          className="[&_select]:h-11"
          onChange={(event) => onSort(event.target.value as AppointmentSortKey)}
        >
          {(Object.keys(SORT_LABELS) as AppointmentSortKey[]).map((key) => (
            <NativeSelectOption key={key} value={key}>
              {SORT_LABELS[key]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="outline"
          className="size-11"
          data-testid="appointments-cards-sort-dir"
          aria-label="Reverse sort order"
          // The page's reducer flips the direction of the active key; a new key
          // would reset to its default, so re-running the active key is the flip.
          onClick={() => onSort(sort)}
        >
          {direction === 'asc' ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
        </Button>
      </div>

      {views.length === 0 ? (
        <div data-testid="appointments-cards-empty">{emptyContent}</div>
      ) : (
        <ul data-testid="appointments-cards-list" className="flex min-w-0 flex-col gap-2">
          {views.map((view) => {
            const appointment = view.appointment
            const detail: string | null = terminalSummary(appointment)
            const content: ReactNode = <CardBody view={view} detail={detail} />
            return (
              <li key={appointment.id} className="min-w-0">
                {appointment.status === 'scheduled' ? (
                  <button
                    type="button"
                    data-testid={`appointment-card-${appointment.id}`}
                    data-status={appointment.status}
                    data-day={view.day}
                    onClick={() => onManage(view)}
                    className={`${CARD_CLASS} hover:bg-muted/50`}
                  >
                    {content}
                    <span className="text-caption text-primary">Manage</span>
                  </button>
                ) : (
                  <div
                    data-testid={`appointment-card-${appointment.id}`}
                    data-status={appointment.status}
                    data-day={view.day}
                    className={CARD_CLASS}
                  >
                    {content}
                    <span className="text-caption text-muted-foreground">Closed</span>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
