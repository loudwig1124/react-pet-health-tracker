/**
 * `/pets/:petId` — the pet overview (07 §3.3).
 *
 * Three regions: an ABOUT rail, the overview panel (summary tiles + latest
 * clinical notes), and a context rail (next visit + recent journal). The old
 * tab strip is gone: the top nav now carries the pet's sections, so this page is
 * only the pet's landing page. Every read is a live query, so the form, the
 * delete cascade and a write from another tab all refresh the page (R10).
 */
import { ArrowLeft, CalendarDays, PawPrint, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { DeletePetDialog } from '@/components/app/DeletePetDialog'
import { DueBadge } from '@/components/app/DueBadge'
import { EmptyState } from '@/components/app/EmptyState'
import { HealthRecordDialog } from '@/components/app/HealthRecordDialog'
import { ListErrorState } from '@/components/app/ListStates'
import { PetAvatar } from '@/components/app/PetAvatar'
import { PetFormDialog } from '@/components/app/PetFormDialog'
import { PageSkeleton } from '@/components/layout/PageSkeleton'
import { Button } from '@/components/ui/button'
import { appendHealthRecord } from '@/lib/db/repositories/health-records'
import { deletePet, updatePet } from '@/lib/db/repositories/pets'
import {
  formatAge,
  formatDateKey,
  formatDateTime,
  formatTime,
  formatWeekdayDayMonth,
} from '@/lib/format'
import { usePetDetailData } from '@/lib/hooks/usePetDetailData'
import { useSettings } from '@/lib/hooks/useSettings'
import { dueDatePhrase } from '@/lib/pets-table'
import { lastVisitDateKey, localDayOfInstant } from '@/lib/rules/calendar'
import { JOURNAL_KIND_LABELS, PET_SEX_LABELS } from '@/lib/rules/constants'
import { healthRecordTitle } from '@/lib/rules/health-records'
import { formatWeight } from '@/lib/rules/settings'
import type { Appointment, HealthRecord, VaccinationDueStatus } from '@/lib/rules/types'
import {
  currentDoses,
  petDueSummary,
  vaccinationDueStatus,
  type VaccinationDoseInput,
} from '@/lib/rules/vaccination-due'

function dueStatusRank(status: VaccinationDueStatus): number {
  if (status === 'overdue') {
    return 0
  }
  return status === 'due_soon' ? 1 : 2
}

function nextScheduled(appointments: readonly Appointment[], nowIso: string): Appointment | null {
  const upcoming = appointments
    .filter((appointment) => appointment.status === 'scheduled' && appointment.scheduledAt > nowIso)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt) || a.id.localeCompare(b.id))
  return upcoming[0] ?? null
}

function AboutRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      data-testid={`about-row-${label.toLowerCase()}`}
      className="flex items-baseline justify-between gap-3"
    >
      <dt className="text-caption text-muted-foreground shrink-0">{label}</dt>
      <dd className="text-small min-w-0 truncate text-right">{value}</dd>
    </div>
  )
}

export function PetDetailPage() {
  const { petId = '' } = useParams<{ petId: string }>()
  const settings = useSettings()
  const live = usePetDetailData(petId, settings)
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [addingRecord, setAddingRecord] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Plan 09: the route owns the one h1; the pet home has no visible heading, so
  // it is sr-only and carries the pet name (the band keeps the breadcrumb only).
  const shell = (title: ReactNode, content: ReactNode) => (
    <div data-testid="pet-detail-route" data-pet-id={petId} data-pet-section="overview">
      <h1 data-testid="page-title" className="sr-only">
        {title}
      </h1>
      {content}
    </div>
  )

  if (live.status === 'loading') {
    return shell('Pet overview', <PageSkeleton variant="detail" />)
  }

  if (live.status === 'error') {
    return shell(
      'Pet overview',
      <ListErrorState what="this pet" error={live.error} onRetry={live.retry} />,
    )
  }

  const data = live.data
  const pet = data.pet
  if (pet === null) {
    return shell(
      'Pet not found',
      <div data-testid="pet-not-found">
        <EmptyState
          icon={<PawPrint aria-hidden="true" />}
          title="Pet not found"
          description="This pet is no longer in the household — it may have been deleted or the link may be out of date."
          action={
            <Button asChild>
              <Link to="/pets">
                <ArrowLeft aria-hidden="true" />
                Back to Pets
              </Link>
            </Button>
          }
        />
      </div>,
    )
  }

  const today = data.today
  const nextAppointment = nextScheduled(data.appointments, data.nowIso)
  const lastVisit = lastVisitDateKey(
    data.appointments,
    data.records.map((record) => record.recordedOn),
  )
  const summary = petDueSummary(data.doses, today, data.windowDays)
  const dueRows = currentDoses(data.doses)
    .map((dose: VaccinationDoseInput) => ({
      dose,
      status: vaccinationDueStatus(dose, today, data.windowDays),
    }))
    .sort((a, b) => {
      const byStatus = dueStatusRank(a.status) - dueStatusRank(b.status)
      if (byStatus !== 0) {
        return byStatus
      }
      if (a.dose.nextDueDate == null || b.dose.nextDueDate == null) {
        return a.dose.nextDueDate == null ? 1 : -1
      }
      return a.dose.nextDueDate < b.dose.nextDueDate ? -1 : 1
    })
  const headline = summary.headline
  // The band carries the pet's name and the breadcrumb only; species and breed
  // live in the About card, so this line keeps age and weight.
  const meta = [formatAge(pet.dateOfBirth, today), formatWeight(pet.weightKg, data.weightUnit)]
    .filter((part): part is string => part !== null && part !== '')
    .join(' · ')

  return shell(
    <span data-testid="pet-name">{pet.name}</span>,
    <>
      <div data-testid="pet-detail" data-pet-id={pet.id} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3" data-testid="pet-header">
          <div className="flex min-w-0 items-center gap-3">
            <PetAvatar pet={pet} size="lg" />
            <div className="flex min-w-0 flex-col gap-1">
              {/* The route's sr-only h1 carries the pet name (`page-title`/
                  `pet-name`); the content keeps the descriptor and badges. */}
              <p className="text-small text-muted-foreground" data-testid="pet-meta">
                {meta}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <DueBadge
                  status={summary.status}
                  detail={
                    headline === null
                      ? null
                      : `${headline.dose.vaccineName} · ${dueDatePhrase(headline.dose.nextDueDate ?? null, today) ?? 'no booster date'}`
                  }
                />
                <span className="text-caption text-muted-foreground">
                  Last visit: {lastVisit === null ? 'none yet' : formatDateKey(lastVisit)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              data-testid="pet-edit"
              onClick={() => setEditing(true)}
            >
              <Pencil aria-hidden="true" />
              Edit pet
            </Button>
            <Button type="button" data-testid="record-add" onClick={() => setAddingRecord(true)}>
              <Plus aria-hidden="true" />
              Add record
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Delete ${pet.name}`}
              title={`Delete ${pet.name}`}
              data-testid="pet-delete"
              onClick={() => setDeleting(true)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_260px]">
          <aside
            data-testid="pet-about"
            aria-label="About this pet"
            className="border-border bg-card flex flex-col gap-5 rounded-xl border p-4"
          >
            <div>
              <p className="text-overline text-muted-foreground">About</p>
              <dl className="mt-2 flex flex-col gap-2">
                <AboutRow label="Owner" value={data.owner?.name ?? 'My household'} />
                <AboutRow label="Born" value={formatDateKey(pet.dateOfBirth)} />
                <AboutRow label="Species" value={pet.species} />
                <AboutRow label="Breed" value={pet.breed ?? 'Not recorded'} />
                <AboutRow label="Age" value={formatAge(pet.dateOfBirth, today)} />
                <AboutRow label="Sex" value={PET_SEX_LABELS[pet.sex]} />
                <AboutRow label="Microchip" value={pet.microchip ?? 'Not recorded'} />
              </dl>
            </div>
            <div>
              <p className="text-overline text-muted-foreground">Due at a glance</p>
              {dueRows.length === 0 ? (
                <p className="text-caption text-muted-foreground mt-2">No vaccines recorded yet.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2.5">
                  {dueRows.map(({ dose, status }) => (
                    <li key={dose.id} className="flex flex-col gap-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-small min-w-0 truncate font-medium">
                          {dose.vaccineName}
                        </span>
                        <DueBadge status={status} />
                      </span>
                      <span className="text-caption text-muted-foreground">
                        {dueDatePhrase(dose.nextDueDate ?? null, today) ?? 'No booster date'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          <section
            className="flex min-w-0 flex-col gap-4"
            aria-label="Pet overview"
            data-testid="pet-section-overview"
          >
            <OverviewPanel
              data={data}
              nextAppointment={nextAppointment}
              lastVisit={lastVisit}
              onViewRecords={() => navigate(`/pets/${pet.id}/records`)}
            />
          </section>

          <aside
            data-testid="pet-rail"
            aria-label="Pet context"
            className="flex min-w-0 flex-col gap-4 lg:col-span-2 xl:col-span-1"
          >
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-overline text-muted-foreground flex items-center gap-1.5">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                Next visit
              </p>
              {nextAppointment === null ? (
                <p className="text-caption text-muted-foreground mt-2">
                  No upcoming visits.{' '}
                  <Link to="/appointments" className="text-primary hover:underline">
                    Appointments
                  </Link>
                </p>
              ) : (
                <div className="mt-2 flex flex-col gap-0.5">
                  <p className="text-small font-medium">
                    {formatDateTime(nextAppointment.scheduledAt)}
                  </p>
                  <p className="text-small">{nextAppointment.purpose}</p>
                  <p className="text-caption text-muted-foreground">{nextAppointment.clinicName}</p>
                </div>
              )}
            </div>

            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-overline text-muted-foreground">Recent</p>
              {data.journal.length === 0 ? (
                <p className="text-caption text-muted-foreground mt-2">Nothing logged yet.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {data.journal.map((entry) => (
                    <li key={entry.id} className="flex items-baseline justify-between gap-2">
                      <span className="text-small min-w-0">
                        <span className="font-medium">{JOURNAL_KIND_LABELS[entry.kind]}</span>
                        {entry.note === null ? null : (
                          <span className="text-muted-foreground"> — {entry.note}</span>
                        )}
                      </span>
                      <span className="text-caption text-muted-foreground whitespace-nowrap">
                        {formatWeekdayDayMonth(localDayOfInstant(entry.occurredAt))}{' '}
                        {formatTime(entry.occurredAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </div>

      {editing ? (
        <PetFormDialog
          pet={pet}
          existingPets={data.pets}
          today={today}
          onClose={() => setEditing(false)}
          onSubmit={async (draft) => {
            await updatePet(pet.id, draft)
          }}
        />
      ) : null}

      {addingRecord ? (
        <HealthRecordDialog
          pets={data.pets}
          defaultPetId={pet.id}
          lockedPet={pet}
          today={today}
          onClose={() => setAddingRecord(false)}
          onSubmit={async (draft) => {
            await appendHealthRecord(draft)
          }}
        />
      ) : null}

      {deleting ? (
        <DeletePetDialog
          pet={pet}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate('/pets')}
          onConfirm={async () => {
            await deletePet(pet.id)
          }}
        />
      ) : null}
    </>,
  )
}

/* -------------------------------------------------------------- tab panels */

interface OverviewPanelProps {
  data: {
    records: HealthRecord[]
  }
  nextAppointment: Appointment | null
  lastVisit: string | null
  onViewRecords: () => void
}

function OverviewPanel({ data, nextAppointment, lastVisit, onViewRecords }: OverviewPanelProps) {
  const latest = data.records.slice(0, 3)
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Next visit"
          value={
            nextAppointment === null ? 'None booked' : formatDateTime(nextAppointment.scheduledAt)
          }
          hint={
            nextAppointment === null
              ? 'Nothing on the calendar'
              : `${nextAppointment.purpose} · ${nextAppointment.clinicName}`
          }
        />
        <SummaryCard
          label="Last visit"
          value={lastVisit === null ? 'No visits yet' : formatDateKey(lastVisit)}
          hint={
            lastVisit === null
              ? 'A completed visit or a clinical note sets this'
              : 'From visits and notes'
          }
        />
        <SummaryCard
          label="Clinical notes"
          value={String(data.records.length)}
          hint={
            data.records.length === 1
              ? '1 note on record'
              : `${data.records.length} notes on record`
          }
        />
      </div>

      <div className="border-border bg-card rounded-xl border">
        <div className="border-border flex items-center justify-between gap-2 border-b p-4">
          <p className="text-overline text-muted-foreground">Latest clinical notes</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="pet-view-records"
            onClick={onViewRecords}
          >
            View all
          </Button>
        </div>
        {latest.length === 0 ? (
          <p className="text-small text-muted-foreground p-4">No clinical notes yet.</p>
        ) : (
          <ul className="divide-border divide-y">
            {latest.map((record) => (
              <li key={record.id} className="flex items-start justify-between gap-3 p-4">
                <div className="flex min-w-0 flex-col">
                  <p className="text-small truncate font-medium">{healthRecordTitle(record)}</p>
                  {record.diagnosis === null ||
                  record.diagnosis === healthRecordTitle(record) ? null : (
                    <p className="text-caption text-muted-foreground truncate">
                      {record.diagnosis}
                    </p>
                  )}
                </div>
                <p className="text-caption text-muted-foreground whitespace-nowrap">
                  {formatDateKey(record.recordedOn)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function SummaryCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    // `min-w-0` on the grid item: a long value (a date-time, a clinic name) must
    // truncate inside the column instead of widening the 360 px page (t31 touch
    // audit caught a 2 px pane overflow here on the pet overview).
    <div className="border-border bg-card flex min-w-0 flex-col gap-1 rounded-xl border p-4">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p className="text-small truncate font-medium">{value}</p>
      <p className="text-caption text-muted-foreground truncate">{hint}</p>
    </div>
  )
}
