import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'

import { addDays, todayKey } from '@/lib/rules/calendar'
import {
  DEMO_ROW_COUNTS,
  TOTAL_DEMO_ROWS,
  demoAppointmentIds,
  demoHealthRecordIds,
  demoJournalEntryIds,
  demoOwnerContact,
  demoPetIds,
  demoVaccinationIds,
} from '@/lib/rules/demo-ownership'
import { assertStrictlyIncreasingCreatedAt, createDemoCreatedAt } from '@/lib/rules/demo-ownership'
import { journalDayKey } from '@/lib/rules/journal'
import {
  currentDoses,
  doseDueStatus,
  headlineVaccinationDose,
  petVaccinationDueStatus,
} from '@/lib/rules/vaccination-due'

import { db } from '../db'
import { createAppointment } from '../repositories/appointments'
import { appendHealthRecord } from '../repositories/health-records'
import { createJournalEntry } from '../repositories/journal'
import { getOwner, saveOwner } from '../repositories/owners'
import { createPet, listPets } from '../repositories/pets'
import { appendVaccination } from '../repositories/vaccinations'
import { clearDemoHousehold, hasDemoData, seedDemoHousehold } from '../seed'
import { makePetDraft, resetDatabaseBeforeEach } from './test-utils'

resetDatabaseBeforeEach()

const SEED_NOW = new Date('2026-11-25T08:00:00.000Z')
const SEED_ISO = SEED_NOW.toISOString()

async function countDemoRows(): Promise<Record<string, number>> {
  return {
    pets: await db.pet
      .where('id')
      .anyOf([...demoPetIds])
      .count(),
    vaccinations: await db.vaccination
      .where('id')
      .anyOf([...demoVaccinationIds])
      .count(),
    healthRecords: await db.health_record
      .where('id')
      .anyOf([...demoHealthRecordIds])
      .count(),
    appointments: await db.appointment
      .where('id')
      .anyOf([...demoAppointmentIds])
      .count(),
    journal: await db.journal_entry
      .where('id')
      .anyOf([...demoJournalEntryIds])
      .count(),
  }
}

describe('R7 demo seed · exact ids and deterministic timestamps', () => {
  it('accepts: the demo household seeds exactly the fixed id lists', async () => {
    await seedDemoHousehold(SEED_NOW)
    expect(await hasDemoData()).toBe(true)

    expect((await db.pet.toArray()).map((row) => row.id).sort()).toEqual([...demoPetIds].sort())
    expect((await db.vaccination.toArray()).map((row) => row.id).sort()).toEqual(
      [...demoVaccinationIds].sort(),
    )
    expect((await db.health_record.toArray()).map((row) => row.id).sort()).toEqual(
      [...demoHealthRecordIds].sort(),
    )
    expect((await db.appointment.toArray()).map((row) => row.id).sort()).toEqual(
      [...demoAppointmentIds].sort(),
    )
    expect((await db.journal_entry.toArray()).map((row) => row.id).sort()).toEqual(
      [...demoJournalEntryIds].sort(),
    )
    expect(await countDemoRows()).toEqual({
      pets: DEMO_ROW_COUNTS.pets,
      vaccinations: DEMO_ROW_COUNTS.vaccinations,
      healthRecords: DEMO_ROW_COUNTS.healthRecords,
      appointments: DEMO_ROW_COUNTS.appointments,
      journal: DEMO_ROW_COUNTS.journalEntries,
    })
  })

  it('accepts: every seeded createdAt is unique, strictly increasing in seed order, and at most the seed instant', async () => {
    await seedDemoHousehold(SEED_NOW)
    const rows = [
      ...(await db.pet.toArray()),
      ...(await db.vaccination.toArray()),
      ...(await db.health_record.toArray()),
      ...(await db.appointment.toArray()),
      ...(await db.journal_entry.toArray()),
    ].map((row) => ({ id: row.id, createdAt: row.createdAt }))

    // Store reads return primary-key order, not insertion order; the contract is
    // that the seed's row order (an index per row) produced this exact sequence.
    const byCreatedAt = [...rows].sort((left, right) =>
      left.createdAt.localeCompare(right.createdAt),
    )
    expect(new Set(rows.map((row) => row.createdAt)).size).toBe(rows.length)
    expect(() => assertStrictlyIncreasingCreatedAt(byCreatedAt)).not.toThrow()
    expect(byCreatedAt.map((row) => row.createdAt)).toEqual(
      Array.from({ length: rows.length }, (_, index) =>
        createDemoCreatedAt(SEED_NOW, index, rows.length),
      ),
    )
    expect(byCreatedAt[byCreatedAt.length - 1]?.createdAt).toBe(SEED_ISO)
    expect(rows.every((row) => row.createdAt <= SEED_ISO)).toBe(true)
    expect(rows).toHaveLength(TOTAL_DEMO_ROWS)
  })

  it('accepts: seeding 160 demo rows stays well inside the e2e budget', async () => {
    const startedAt = performance.now()
    await seedDemoHousehold(SEED_NOW)
    const elapsedMs = performance.now() - startedAt

    expect(await db.pet.count()).toBe(DEMO_ROW_COUNTS.pets)
    expect(await db.journal_entry.count()).toBe(DEMO_ROW_COUNTS.journalEntries)
    // The toggle runs this in a browser; 1 s is the demo's accepted ceiling.
    expect(elapsedMs).toBeLessThan(1000)
  })

  it('rejects: a second seed is a no-op, not duplicate rows', async () => {
    expect(await seedDemoHousehold(SEED_NOW)).toBe(true)
    const before = await countDemoRows()
    const beforePets = (await db.pet.toArray()).map((pet) => pet.createdAt)

    expect(await seedDemoHousehold(new Date('2026-12-01T08:00:00.000Z'))).toBe(false)
    expect(await countDemoRows()).toEqual(before)
    expect((await db.pet.toArray()).map((pet) => pet.createdAt)).toEqual(beforePets)
  })

  it('accepts: six pets across dog, cat and rabbit with distinct breeds, sexes and birthdays', async () => {
    await seedDemoHousehold(SEED_NOW)
    const pets = await db.pet.toArray()
    expect(pets).toHaveLength(6)

    expect(new Set(pets.map((pet) => pet.species))).toEqual(new Set(['Dog', 'Cat', 'Rabbit']))
    expect(new Set(pets.map((pet) => pet.breed)).size).toBe(pets.length)
    expect(new Set(pets.map((pet) => pet.dateOfBirth)).size).toBe(pets.length)
    expect(new Set(pets.map((pet) => pet.sex)).size).toBeGreaterThan(1)
    expect(pets.every((pet) => pet.breed !== null && pet.weightKg > 0)).toBe(true)
  })

  it('accepts: the doses cover overdue, due-soon, up-to-date and superseded history', async () => {
    await seedDemoHousehold(SEED_NOW)
    const today = todayKey(SEED_NOW)
    const pets = await db.pet.toArray()
    const doses = await db.vaccination.toArray()
    expect(doses).toHaveLength(DEMO_ROW_COUNTS.vaccinations)

    const worstByPet = new Map<string, string>()
    const headlineByPet = new Map<string, string | undefined>()
    let overdue = 0
    let dueSoon = 0
    let superseded = 0

    for (const pet of pets) {
      const petDoses = doses.filter((dose) => dose.petId === pet.id)
      const current = currentDoses(petDoses)
      // Dose history beyond the current one is how "newest dose wins" is proven.
      superseded += petDoses.length - current.length
      for (const dose of current) {
        const status = doseDueStatus(dose.nextDueDate, today)
        if (status === 'overdue') {
          overdue += 1
        } else if (status === 'due_soon') {
          dueSoon += 1
        }
      }
      worstByPet.set(pet.name, petVaccinationDueStatus(petDoses, today))
      headlineByPet.set(pet.name, headlineVaccinationDose(petDoses)?.vaccineName)
    }

    expect(overdue).toBe(2)
    expect(dueSoon).toBe(3)
    expect(superseded).toBeGreaterThanOrEqual(12)
    expect(worstByPet.get('Bella')).toBe('overdue')
    expect(worstByPet.get('Miso')).toBe('due_soon')
    expect(worstByPet.get('Coco')).toBe('due_soon')
    expect(worstByPet.get('Nala')).toBe('overdue')
    expect(worstByPet.get('Pepper')).toBe('due_soon')
    expect(worstByPet.get('Juniper')).toBe('up_to_date')
    expect(headlineByPet.get('Bella')).toBe('Rabies')
    expect(headlineByPet.get('Miso')).toBe('FeLV')
    expect(headlineByPet.get('Nala')).toBe('FVRCP')
  })

  it('accepts: 24 visits split across completed, cancelled, no-show and upcoming on two clinics', async () => {
    await seedDemoHousehold(SEED_NOW)
    const appointments = await db.appointment.toArray()
    expect(appointments).toHaveLength(DEMO_ROW_COUNTS.appointments)

    const byStatus = (status: string) => appointments.filter((row) => row.status === status)
    expect(byStatus('scheduled')).toHaveLength(6)
    expect(byStatus('completed')).toHaveLength(13)
    expect(byStatus('cancelled')).toHaveLength(3)
    expect(byStatus('no_show')).toHaveLength(2)

    expect(new Set(appointments.map((row) => row.clinicName))).toEqual(
      new Set(['Paws & Claws Veterinary Clinic', 'Riverside Animal Hospital']),
    )
    // The household row (petId null) is demonstrable without deleting a pet.
    expect(
      appointments.filter((row) => row.status === 'scheduled' && row.petId === null),
    ).toHaveLength(1)
    expect(byStatus('scheduled').every((row) => row.scheduledAt > SEED_ISO)).toBe(true)
    expect(byStatus('completed').every((row) => row.completedAt !== null)).toBe(true)
    expect(byStatus('completed').every((row) => row.scheduledAt < SEED_ISO)).toBe(true)
    expect(byStatus('cancelled').every((row) => (row.cancelReason ?? '').length > 0)).toBe(true)
    expect(
      byStatus('no_show').every((row) => row.petId !== null && row.scheduledAt < SEED_ISO),
    ).toBe(true)
  })

  it('accepts: 30 clinical notes, five per pet, with untracked diagnosis cases', async () => {
    await seedDemoHousehold(SEED_NOW)
    const records = await db.health_record.toArray()
    expect(records).toHaveLength(DEMO_ROW_COUNTS.healthRecords)

    for (const pet of await db.pet.toArray()) {
      expect(records.filter((row) => row.petId === pet.id)).toHaveLength(5)
    }
    expect(records.filter((row) => row.diagnosis === null).length).toBeGreaterThanOrEqual(4)
    expect(records.every((row) => (row.condition ?? '').trim().length > 0)).toBe(true)
  })

  it('accepts: 60 journal entries over the last 90 days covering all seven kinds', async () => {
    await seedDemoHousehold(SEED_NOW)
    const today = todayKey(SEED_NOW)
    const journal = await db.journal_entry.toArray()
    expect(journal).toHaveLength(DEMO_ROW_COUNTS.journalEntries)

    for (const pet of await db.pet.toArray()) {
      expect(journal.filter((row) => row.petId === pet.id)).toHaveLength(10)
    }
    expect(new Set(journal.map((row) => row.kind))).toEqual(
      new Set(['walk', 'fed', 'meds', 'grooming', 'training', 'note', 'symptom']),
    )
    expect(
      journal.every((row) => {
        const day = journalDayKey(row)
        return day >= addDays(today, -90) && day <= today
      }),
    ).toBe(true)
    // Walks carry a duration; the other kinds may not.
    const walks = journal.filter((row) => row.kind === 'walk')
    expect(walks.length).toBeGreaterThan(0)
    expect(walks.every((row) => (row.durationMinutes ?? 0) >= 15)).toBe(true)
  })
})

describe('R7/R8 demo clear · exact ids, user rows survive', () => {
  async function addUserHousehold(): Promise<{ petId: string; journalId: string }> {
    const pet = await createPet(makePetDraft({ name: 'Rex', microchip: '900215004777777' }))
    const journal = await createJournalEntry(
      {
        petId: pet.id,
        kind: 'walk',
        occurredAt: SEED_ISO,
        note: 'Owner walk',
        durationMinutes: 20,
      },
      SEED_NOW,
    )
    await appendVaccination(
      {
        petId: pet.id,
        vaccineTypeId: null,
        vaccineName: 'Rabies',
        vaccinationDate: '2026-01-01',
        nextDueDate: '2027-01-01',
        vetName: null,
      },
      SEED_NOW,
    )
    await appendHealthRecord(
      {
        petId: pet.id,
        recordedOn: '2026-02-01',
        condition: 'Owner note',
        diagnosis: null,
        treatment: null,
        prescribedMedication: null,
        vetName: null,
      },
      SEED_NOW,
    )
    return { petId: pet.id, journalId: journal.id }
  }

  it('accepts: seed → add a pet → clear leaves the owner pet and its rows', async () => {
    await seedDemoHousehold(SEED_NOW)
    const { petId, journalId } = await addUserHousehold()

    await clearDemoHousehold(SEED_NOW)

    expect(await hasDemoData()).toBe(false)
    expect(await countDemoRows()).toEqual({
      pets: 0,
      vaccinations: 0,
      healthRecords: 0,
      appointments: 0,
      journal: 0,
    })
    expect((await listPets()).map((pet) => pet.id)).toEqual([petId])
    expect(await db.journal_entry.get(journalId)).toBeDefined()
    expect(await db.vaccination.where('petId').equals(petId).count()).toBe(1)
    expect(await db.health_record.where('petId').equals(petId).count()).toBe(1)
  })

  it('accepts: a user visit attached to a demo pet becomes a Household visit on clear', async () => {
    await seedDemoHousehold(SEED_NOW)
    const mine = await createAppointment(
      {
        petId: demoPetIds[0],
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: 'Owner-booked visit for the demo pet',
        scheduledAt: '2026-12-05T02:30:00.000Z',
      },
      SEED_NOW,
    )
    expect(mine.id).not.toMatch(/^demo-/)

    await clearDemoHousehold(SEED_NOW)

    // The owner's visit survives; the demo pet it pointed at does not.
    expect((await db.appointment.get(mine.id))?.petId).toBeNull()
    expect(await db.pet.get(demoPetIds[0])).toBeUndefined()
  })

  it('accepts: clear → seed → clear leaves no orphans or duplicates', async () => {
    const { petId, journalId } = await addUserHousehold()

    await seedDemoHousehold(SEED_NOW)
    await clearDemoHousehold(SEED_NOW)
    await seedDemoHousehold(SEED_NOW)
    await clearDemoHousehold(SEED_NOW)

    expect(await hasDemoData()).toBe(false)
    expect(await countDemoRows()).toEqual({
      pets: 0,
      vaccinations: 0,
      healthRecords: 0,
      appointments: 0,
      journal: 0,
    })
    expect((await listPets()).map((pet) => pet.id)).toEqual([petId])
    expect(await db.journal_entry.get(journalId)).toBeDefined()
    // No duplicate rows anywhere.
    expect(await db.pet.count()).toBe(1)
    expect(await db.journal_entry.count()).toBe(1)
    expect(await db.vaccination.count()).toBe(1)
    expect(await db.health_record.count()).toBe(1)
  })

  it('rejects: a demo-* prefix alone does not make a row removable (exact-list ownership)', async () => {
    const template = await createPet(makePetDraft({ microchip: null }))
    await db.pet.delete(template.id)
    const impostor = { ...template, id: 'demo-pet-impostor' }
    await db.pet.add(impostor)

    await seedDemoHousehold(SEED_NOW)
    await clearDemoHousehold(SEED_NOW)

    expect(await db.pet.get('demo-pet-impostor')).toBeDefined()
    expect((await listPets()).map((pet) => pet.id)).toEqual(['demo-pet-impostor'])
  })

  it('accepts: the persona ships contact details and clearing restores the untouched placeholder', async () => {
    await seedDemoHousehold(SEED_NOW)
    const seeded = await getOwner()
    expect(seeded?.name).toBe('Daniel Ludwig')
    expect(seeded?.email).toBe(demoOwnerContact.email)
    expect(seeded?.phone).toBe(demoOwnerContact.phone)
    expect(seeded?.address).toBe(demoOwnerContact.address)

    // Untouched persona (name + the contacts the seed wrote) → placeholder back.
    await clearDemoHousehold(SEED_NOW)
    const restored = await getOwner()
    expect(restored?.name).toBe('My household')
    expect(restored?.email).toBe('')
    expect(restored?.phone).toBe('')
    expect(restored?.address).toBe('')
  })

  it('accepts: clearing keeps a typed owner name or contact detail', async () => {
    await seedDemoHousehold(SEED_NOW)

    await saveOwner(
      { name: 'Daniel Ludwig', email: 'daniel@example.com', phone: '', address: '' },
      SEED_NOW,
    )
    await clearDemoHousehold(SEED_NOW)
    expect((await getOwner())?.name).toBe('Daniel Ludwig')
    expect((await getOwner())?.email).toBe('daniel@example.com')

    await db.owner.clear()
    await seedDemoHousehold(SEED_NOW)
    await saveOwner({ name: 'Dana Ludwig', email: '', phone: '', address: '' }, SEED_NOW)
    await clearDemoHousehold(SEED_NOW)
    expect((await getOwner())?.name).toBe('Dana Ludwig')
  })

  it('rejects: seeding never overwrites a name the owner typed', async () => {
    await saveOwner({ name: 'Dana Ludwig', email: '', phone: '', address: '' }, SEED_NOW)
    await seedDemoHousehold(SEED_NOW)
    expect((await getOwner())?.name).toBe('Dana Ludwig')
  })
})

describe('R1 parity · seeded doses feed the newest-dose rule unchanged', () => {
  it('accepts: currentDoses keeps one current dose per vaccine and ignores superseded rows', async () => {
    await seedDemoHousehold(SEED_NOW)
    const bellaDoses = await db.vaccination.where('petId').equals(demoPetIds[0]).toArray()
    const current = currentDoses(bellaDoses)
    expect(current).toHaveLength(5)
    expect(new Set(current.map((dose) => dose.vaccineName))).toEqual(
      new Set(['Rabies', 'DHPP', 'Leptospirosis', 'Bordetella', 'Deworming']),
    )
    expect(current.length).toBeLessThan(bellaDoses.length)

    const misoDoses = await db.vaccination.where('petId').equals(demoPetIds[1]).toArray()
    const misoCurrent = currentDoses(misoDoses)
    expect(misoCurrent.length).toBeLessThan(misoDoses.length)
    expect(petVaccinationDueStatus(misoDoses, todayKey(SEED_NOW))).toBe('due_soon')
  })
})
