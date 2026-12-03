/**
 * Home's upcoming-appointments read model (plan 11).
 *
 * The dashboard already loads every appointment for the counters, and plan 10's
 * `isUpcomingVisit` is the one rule the repository, the Appointments page's
 * Upcoming view and the band badge share. This pure helper turns that same
 * array into the "Next appointments" rows — no second query, no schema change,
 * no clock read (`now` is a parameter).
 */

import { isUpcomingVisit } from '@/lib/desktop/attention'
import { localDayOfInstant } from '@/lib/rules/calendar'
import type { Appointment, DateKey, Pet } from '@/lib/rules/types'

export interface UpcomingAppointment {
  appointment: Appointment
  /** Pet name, or "Household" for a visit without a pet / a deleted pet. */
  petLabel: string
  /** Local calendar day of the visit (R4). */
  day: DateKey
}

export interface UpcomingAppointmentsInput {
  appointments: readonly Appointment[]
  pets: readonly Pick<Pet, 'id' | 'name'>[]
  now: Date
}

/**
 * Scheduled visits strictly after `now`, soonest first (stable id tiebreak).
 * The list is returned whole so the card can show its four rows and print the
 * full count in the header; the caller caps the rendered rows.
 */
export function buildUpcomingAppointments({
  appointments,
  pets,
  now,
}: UpcomingAppointmentsInput): UpcomingAppointment[] {
  const petNames = new Map(pets.map((pet) => [pet.id, pet.name] as const))

  return appointments
    .filter((appointment) => isUpcomingVisit(appointment, now))
    .map((appointment) => ({
      appointment,
      petLabel:
        appointment.petId === null ? 'Household' : (petNames.get(appointment.petId) ?? 'Household'),
      day: localDayOfInstant(appointment.scheduledAt),
    }))
    .sort(
      (left, right) =>
        left.appointment.scheduledAt.localeCompare(right.appointment.scheduledAt) ||
        left.appointment.id.localeCompare(right.appointment.id),
    )
}
