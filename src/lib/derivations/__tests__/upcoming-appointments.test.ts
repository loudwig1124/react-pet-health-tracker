import { describe, expect, it } from 'vitest'

import { buildUpcomingAppointments } from '@/lib/derivations/upcoming-appointments'
import type { Appointment, Pet } from '@/lib/rules/types'

/**
 * Plan 11 — Home's Next appointments rows.
 *
 * The dashboard already loads every appointment for the counters; this pure
 * helper reuses plan 10's one upcoming rule (`scheduled` + strictly after now)
 * and sorts soonest-first. It must never add a query or read a clock.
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
}): Appointment {
  return {
    id: input.id,
    petId: input.petId,
    clinicName: 'Paws & Claws',
    purpose: 'Check-up',
    scheduledAt: input.at.toISOString(),
    status: input.status ?? 'scheduled',
    completedAt: null,
    cancelReason: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const NOW = new Date(2026, 10, 25, 9, 0, 0)
const minutes = (offset: number): Date => new Date(NOW.getTime() + offset * 60_000)

const PETS = [pet('bella', 'Bella'), pet('miso', 'Miso')]

describe('buildUpcomingAppointments — Home row 1 (plan 11)', () => {
  it('keeps scheduled visits strictly after now, soonest first', () => {
    const rows = buildUpcomingAppointments({
      appointments: [
        appointment({ id: 'later', petId: 'bella', at: minutes(120) }),
        appointment({ id: 'past', petId: 'bella', at: minutes(-1) }),
        appointment({ id: 'soonest', petId: 'miso', at: minutes(30) }),
        appointment({ id: 'completed', petId: 'bella', at: minutes(60), status: 'completed' }),
        appointment({ id: 'cancelled', petId: 'miso', at: minutes(90), status: 'cancelled' }),
      ],
      pets: PETS,
      now: NOW,
    })

    expect(rows.map((row) => row.appointment.id)).toEqual(['soonest', 'later'])
    expect(rows.map((row) => row.petLabel)).toEqual(['Miso', 'Bella'])
    expect(rows[0]?.day).toBe('2026-11-25')
  })

  it('names a visit without a pet (or with a deleted pet) as Household', () => {
    const rows = buildUpcomingAppointments({
      appointments: [
        appointment({ id: 'household', petId: null, at: minutes(60) }),
        appointment({ id: 'gone', petId: 'deleted-pet', at: minutes(120) }),
      ],
      pets: PETS,
      now: NOW,
    })

    expect(rows.map((row) => row.petLabel)).toEqual(['Household', 'Household'])
  })

  it('returns an empty list when nothing is upcoming', () => {
    expect(
      buildUpcomingAppointments({
        appointments: [
          appointment({ id: 'past', petId: 'bella', at: minutes(-60) }),
          appointment({ id: 'done', petId: 'bella', at: minutes(60), status: 'completed' }),
        ],
        pets: PETS,
        now: NOW,
      }),
    ).toEqual([])
  })
})
