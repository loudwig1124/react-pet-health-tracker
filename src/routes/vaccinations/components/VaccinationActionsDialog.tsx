/**
 * Dose actions dialog — the Appointments "Manage" pattern, reused rather than
 * invented: one row control opens a small surface with the two actions the row
 * used to split across `Edit` and `+ Add dose`.
 *
 * Both choices open the existing `VaccinationDialog` (edit carries its Delete
 * action; add preselects the dose's pet), so no form logic is forked and no
 * dropdown dependency is introduced. The dialog lives in the lazy
 * `/vaccinations` chunk and reuses primitives already there — the added cost is
 * only this component's own JS.
 */
import { DueStatusChip } from '@/components/app/ScheduleChips'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { DialogSheetContent } from '@/components/ui/dialog-sheet'
import type { Vaccination } from '@/lib/rules/types'
import { formatDateKey } from '@/lib/schedule/format'
import type { VaccinationView } from '@/lib/schedule/vaccinations'

export interface VaccinationActionsDialogProps {
  view: VaccinationView
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Opens the existing edit form for this dose (it carries Delete). */
  onEdit: (dose: Vaccination) => void
  /** Opens the existing add form preselected to this row's pet. */
  onAddDose: (petId: string) => void
}

export function VaccinationActionsDialog({
  view,
  open,
  onOpenChange,
  onEdit,
  onAddDose,
}: VaccinationActionsDialogProps) {
  const dose = view.dose
  const dueDate = dose.nextDueDate === null ? 'not tracked' : formatDateKey(dose.nextDueDate)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogSheetContent
        className="sm:max-w-md"
        data-testid="vaccination-actions-dialog"
        data-dose-id={dose.id}
      >
        <DialogHeader>
          <DialogTitle>Dose actions</DialogTitle>
          <DialogDescription>
            {view.petLabel} · {view.vaccineLabel}
            <br />
            <span className="tabular-nums">
              Given {formatDateKey(dose.vaccinationDate)} · next due {dueDate}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <DueStatusChip status={view.chipStatus} doseStatus={view.dueStatus} />
            {view.isCurrent ? null : (
              <span className="text-caption text-muted-foreground">History row</span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              data-testid={`vaccination-manage-edit-${dose.id}`}
              onClick={() => onEdit(dose)}
            >
              Edit this dose
            </Button>
            <Button
              type="button"
              variant="outline"
              data-testid={`vaccination-manage-add-${dose.id}`}
              onClick={() => onAddDose(dose.petId)}
            >
              Add a dose for {view.petLabel}
            </Button>
          </div>

          <p className="text-caption text-muted-foreground">
            Editing opens the dose form with its Delete action. Adding starts a new dose for{' '}
            {view.petLabel}.
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogSheetContent>
    </Dialog>
  )
}
