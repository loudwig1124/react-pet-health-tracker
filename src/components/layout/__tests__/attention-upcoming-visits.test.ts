import { describe, expect, it } from 'vitest'

import { computeHouseholdAttention, isUpcomingVisit } from '@/lib/desktop/attention'
import type { Appointment, Pet } from '@/lib/rules/types'

/**
 * t13 / plan 10 — the band badges' scope-adaptive model.
 *
 * `useAttentionCounts(petId)` narrows the loaded rows to the scope in memory and
 * runs this one derivation, so the count rule itself is tested here: an
 * appointment is upcoming when it is still `scheduled` and its instant is
 * strictly after the clock — the same rule the repository and the Appointments
 * page's Upcoming view use.
 */

function pet(id: string, name: string): Pet {
  return {
    id,
    ownerId: 'owner',
    name,
    species: 'Dog',
    breed: null,
    sex: 'unknown',
    dateOfBirth: '2020-01-01',
    weightKg: 10,
    microchip: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function appointment(input: {
  id: string
  petId: string | null
  at: Date
  status?: Appointment['status']
  purpose?: string
}): Appointment {
  return {
    id: input.id,
    petId: input.petId,
    clinicName: 'Paws & Claws',
    purpose: input.purpose ?? 'Check-up',
    scheduledAt: input.at.toISOString(),
    status: input.status ?? 'scheduled',
    completedAt: null,
    cancelReason: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const NOW = new Date(2026, 10, 25, 9, 0, 0) // Wednesday 25 Nov 2026, 09:00 local.
const minutes = (offset: number): Date => new Date(NOW.getTime() + offset * 60_000)

function countFor(appointments: readonly Appointment[], petId: string | null = null): number {
  // This mirrors the hook's scope step (plan 10): filter the household rows in
  // memory, then run the one derivation. No second query, no new index.
  const pets = [pet('bella', 'Bella'), pet('miso', 'Miso')]
  const scoped =
    petId === null
      ? { pets, appointments }
      : {
          pets: pets.filter((row) => row.id === petId),
          appointments: appointments.filter((row) => row.petId === petId),
        }
  return computeHouseholdAttention({
    pets: scoped.pets,
    doses: [],
    appointments: scoped.appointments,
    now: NOW,
    windowDays: 30,
  }).upcomingVisits
}

const FLEET: Appointment[] = [
  // Earlier today: scheduled, but its instant has passed — not upcoming.
  appointment({ id: 'past-today', petId: 'bella', at: minutes(-60) }),
  appointment({ id: 'upcoming-today', petId: 'bella', at: minutes(60) }),
  appointment({ id: 'tomorrow-miso', petId: 'miso', at: minutes(60 * 24) }),
  appointment({ id: 'household-visit', petId: null, at: minutes(60 * 48) }),
  appointment({
    id: 'completed',
    petId: 'bella',
    at: minutes(60 * 24),
    status: 'completed',
  }),
  appointment({
    id: 'cancelled',
    petId: 'bella',
    at: minutes(60 * 24),
    status: 'cancelled',
  }),
  appointment({
    id: 'no-show',
    petId: 'bella',
    at: minutes(60 * 24),
    status: 'no_show',
  }),
]

describe('appointments badge model (t13, plan 10)', () => {
  it('counts scheduled visits strictly after now, only', () => {
    // upcoming-today + tomorrow-miso + household-visit; the earlier-today,
    // completed, cancelled and no-show rows never count.
    expect(countFor(FLEET)).toBe(3)
  })

  it('the same rows scope to one pet when the route fixes it', () => {
    // Bella: one upcoming today. Miso: one tomorrow. The household-level visit
    // (petId null) is not in a pet's scope, matching the page's pet filter.
    expect(countFor(FLEET, 'bella')).toBe(1)
    expect(countFor(FLEET, 'miso')).toBe(1)
    expect(countFor(FLEET, 'coco')).toBe(0)
  })

  it('an empty household counts zero (the badge renders nothing)', () => {
    expect(countFor([])).toBe(0)
  })

  it('isUpcomingVisit treats the instant as a strict boundary', () => {
    const exactlyNow = appointment({ id: 'now', petId: 'bella', at: NOW })
    const oneMsLater = appointment({ id: 'later', petId: 'bella', at: new Date(NOW.getTime() + 1) })
    const secondsBefore = appointment({
      id: 'before',
      petId: 'bella',
      at: new Date(NOW.getTime() - 1),
    })
    expect(isUpcomingVisit(oneMsLater, NOW)).toBe(true)
    expect(isUpcomingVisit(exactlyNow, NOW)).toBe(false)
    expect(isUpcomingVisit(secondsBefore, NOW)).toBe(false)
    expect(
      isUpcomingVisit(
        appointment({ id: 'closed', petId: 'bella', at: minutes(60), status: 'completed' }),
        NOW,
      ),
    ).toBe(false)
  })
})
