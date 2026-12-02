import { describe, expect, it } from 'vitest'

import {
  DEMO_APPOINTMENT_COUNT,
  DEMO_CREATED_AT_STEP_MS,
  DEMO_HEALTH_RECORD_COUNTS,
  DEMO_JOURNAL_COUNTS,
  DEMO_ROW_COUNTS,
  DEMO_VACCINATION_COUNTS,
  TOTAL_DEMO_ROWS,
  allDemoIds,
  assertStrictlyIncreasingCreatedAt,
  createDemoCreatedAt,
  demoAppointmentIds,
  demoHealthRecordIds,
  demoIdsFor,
  demoJournalEntryIds,
  demoOwnerContact,
  demoOwnerPersonaName,
  demoPetIds,
  demoVaccinationIds,
  hasAnyDemoRows,
  isDemoEntityId,
  isDemoPrefixId,
  missingDemoIds,
  partitionDemoRows,
  planDemoOwnerRestore,
} from './demo-ownership'

const SEED_NOW = '2026-11-25T08:00:00.000Z'

describe('R7 demo ownership · exact id lists', () => {
  it('accepts: the six-pet household matches the frozen demo spec', () => {
    expect(demoPetIds).toEqual([
      'demo-pet-bella',
      'demo-pet-miso',
      'demo-pet-coco',
      'demo-pet-nala',
      'demo-pet-pepper',
      'demo-pet-juniper',
    ])
    expect(demoOwnerPersonaName).toBe('Daniel Ludwig')

    // Every row count is the frozen plan, and the ids are literal `demo-*`
    // strings — never an id range (bug D1).
    expect(demoVaccinationIds).toHaveLength(
      Object.values(DEMO_VACCINATION_COUNTS).reduce((sum, count) => sum + count, 0),
    )
    expect(demoVaccinationIds).toHaveLength(40)
    expect(demoHealthRecordIds).toHaveLength(
      Object.values(DEMO_HEALTH_RECORD_COUNTS).reduce((sum, count) => sum + count, 0),
    )
    expect(demoHealthRecordIds).toHaveLength(30)
    expect(demoAppointmentIds).toHaveLength(DEMO_APPOINTMENT_COUNT)
    expect(demoAppointmentIds).toHaveLength(24)
    expect(demoJournalEntryIds).toHaveLength(
      Object.values(DEMO_JOURNAL_COUNTS).reduce((sum, count) => sum + count, 0),
    )
    expect(demoJournalEntryIds).toHaveLength(60)

    expect(DEMO_ROW_COUNTS).toEqual({
      pets: 6,
      vaccinations: 40,
      healthRecords: 30,
      appointments: 24,
      journalEntries: 60,
    })
    expect(TOTAL_DEMO_ROWS).toBe(160)
    expect(allDemoIds()).toHaveLength(TOTAL_DEMO_ROWS)
    for (const id of allDemoIds()) {
      expect(id.startsWith('demo-')).toBe(true)
      expect(id.length).toBeGreaterThan('demo-'.length)
    }
    // Spot-check the generated literal shape the seeder indexes by order.
    expect(demoVaccinationIds.slice(0, 2)).toEqual([
      'demo-vaccination-bella-01',
      'demo-vaccination-bella-02',
    ])
    expect(demoJournalEntryIds.slice(-1)).toEqual(['demo-journal-juniper-10'])
    expect(demoAppointmentIds.slice(0, 2)).toEqual(['demo-appointment-01', 'demo-appointment-02'])
  })

  it('rejects: duplicate demo ids would make clear/reseed ambiguous', () => {
    for (const table of [
      'pet',
      'vaccination',
      'healthRecord',
      'appointment',
      'journalEntry',
    ] as const) {
      const ids = demoIdsFor(table)
      expect(new Set(ids).size).toBe(ids.length)
    }
    expect(new Set(allDemoIds()).size).toBe(allDemoIds().length)
  })

  it('accepts: clearing removes exactly the listed ids and user rows survive', () => {
    const userPet = { id: '6f1c2f3e-0000-4000-8000-000000000001', name: 'Owner pet' }
    const holder = { id: '6f1c2f3e-0000-4000-8000-000000000002', name: 'Owner appointment' }
    const seeded = demoPetIds.map((id) => ({ id, name: `Demo pet ${id}` }))
    const rows = [...seeded, userPet]
    const { demo, user } = partitionDemoRows(rows, 'pet')
    expect(demo.map((row) => row.id)).toEqual([...demoPetIds])
    expect(user).toEqual([userPet])

    const [firstAppointmentId = 'demo-appointment-01'] = demoAppointmentIds
    const appointmentRows = [{ id: firstAppointmentId }, holder]
    expect(partitionDemoRows(appointmentRows, 'appointment').user).toEqual([holder])
  })

  it('rejects: a demo-* prefix alone never grants ownership (no range, no prefix test)', () => {
    const impostor = { id: 'demo-pet-impostor', name: 'Typed by the owner' }
    expect(isDemoPrefixId(impostor.id)).toBe(true)
    expect(isDemoEntityId('pet', impostor.id)).toBe(false)
    const { demo, user } = partitionDemoRows([{ id: demoPetIds[0] }, impostor], 'pet')
    expect(demo.map((row) => row.id)).toEqual([demoPetIds[0]])
    expect(user).toEqual([impostor])
    // The fixed list is authoritative for "demo exists" too.
    expect(hasAnyDemoRows([impostor], 'pet')).toBe(false)
    expect(hasAnyDemoRows([{ id: demoPetIds[0] }], 'pet')).toBe(true)
  })

  it('accepts: seed → add pet → clear leaves the owner pet alive', () => {
    const seeded = demoPetIds.map((id) => ({ id }))
    const ownerPet = { id: '6f1c2f3e-0000-4000-8000-000000000003' }
    const afterSeedAndAdd = [...seeded, ownerPet]
    const afterClear = partitionDemoRows(afterSeedAndAdd, 'pet').user
    expect(afterClear).toEqual([ownerPet])
  })

  it('accepts: clear → seed → clear leaves no rows or duplicates', () => {
    const seed = () => demoPetIds.map((id) => ({ id }))
    const clear = (rows: { id: string }[]) => partitionDemoRows(rows, 'pet').user
    const firstClear = clear(seed())
    expect(firstClear).toEqual([])
    const reseeded = [...clear(seed()), ...seed()]
    expect(partitionDemoRows(reseeded, 'pet').demo.map((row) => row.id)).toEqual([...demoPetIds])
    expect(clear(reseeded)).toEqual([])
    expect(missingDemoIds(seed(), 'pet')).toEqual([])
    expect(missingDemoIds([{ id: demoPetIds[0] }], 'pet')).toEqual(demoPetIds.slice(1))
  })
})

describe('R7 demo ownership · strictly increasing seed createdAt', () => {
  it('accepts: the seed helper yields unique ascending instants at most now', () => {
    const totalRows = 16
    const instants = Array.from({ length: totalRows }, (_, index) =>
      createDemoCreatedAt(SEED_NOW, index, totalRows),
    )
    expect(new Set(instants).size).toBe(totalRows)
    expect(instants[totalRows - 1]).toBe(SEED_NOW)
    expect(Date.parse(instants[0] ?? '')).toBe(
      Date.parse(SEED_NOW) - (totalRows - 1) * DEMO_CREATED_AT_STEP_MS,
    )
    expect(() =>
      assertStrictlyIncreasingCreatedAt(
        instants.map((createdAt, index) => ({ id: `row-${index}`, createdAt })),
      ),
    ).not.toThrow()
  })

  it('rejects: equal or descending createdAts would make ranking order-dependent', () => {
    expect(() =>
      assertStrictlyIncreasingCreatedAt([
        { id: 'a', createdAt: '2026-11-25T08:00:00.000Z' },
        { id: 'b', createdAt: '2026-11-25T08:00:00.000Z' },
      ]),
    ).toThrow(/strictly increasing/)
    expect(() =>
      assertStrictlyIncreasingCreatedAt([
        { id: 'a', createdAt: '2026-11-25T08:00:01.000Z' },
        { id: 'b', createdAt: '2026-11-25T08:00:00.999Z' },
      ]),
    ).toThrow(/strictly increasing/)
  })

  it('rejects: invalid seed indexes and row counts', () => {
    expect(() => createDemoCreatedAt(SEED_NOW, -1, 4)).toThrow(RangeError)
    expect(() => createDemoCreatedAt(SEED_NOW, 4, 4)).toThrow(RangeError)
    expect(() => createDemoCreatedAt(SEED_NOW, 0, 0)).toThrow(RangeError)
    expect(() => createDemoCreatedAt('not-a-date', 0, 1)).toThrow(TypeError)
  })
})

describe('R7 demo ownership · restoring the placeholder owner', () => {
  it('accepts: an untouched demo persona returns to "My household"', () => {
    expect(
      planDemoOwnerRestore({ name: 'Daniel Ludwig', email: '', phone: '', address: '' }),
    ).toEqual({
      name: 'My household',
      email: '',
      phone: '',
      address: '',
    })
    expect(
      planDemoOwnerRestore({ name: 'Daniel Ludwig', email: '  ', phone: ' ', address: ' ' }),
    ).toEqual({
      name: 'My household',
      email: '',
      phone: '',
      address: '',
    })
    // The seeded persona's own contact details are still "untouched".
    expect(
      planDemoOwnerRestore({
        name: 'Daniel Ludwig',
        email: demoOwnerContact.email,
        phone: demoOwnerContact.phone,
        address: demoOwnerContact.address,
      }),
    ).toEqual({ name: 'My household', email: '', phone: '', address: '' })
  })

  it('accepts: the demo persona carries plausible contact details and address', () => {
    expect(demoOwnerContact.email).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/)
    expect(demoOwnerContact.phone).toMatch(/^\+?[\d ()-]{7,}$/)
    expect(demoOwnerContact.address.length).toBeGreaterThan(10)
    expect(demoOwnerContact.address.length).toBeLessThanOrEqual(200)
  })

  it('rejects: a typed address keeps the owner row, even when the rest matches', () => {
    expect(
      planDemoOwnerRestore({
        name: 'Daniel Ludwig',
        email: demoOwnerContact.email,
        phone: demoOwnerContact.phone,
        address: '1 Somewhere Else, Cebu City',
      }),
    ).toBeNull()
  })

  it('rejects: a typed name or any contact detail is left alone', () => {
    expect(
      planDemoOwnerRestore({ name: 'Daniel Cruz', email: '', phone: '', address: '' }),
    ).toBeNull()
    expect(
      planDemoOwnerRestore({
        name: 'Daniel Ludwig',
        email: 'daniel@example.com',
        phone: '',
        address: '',
      }),
    ).toBeNull()
    expect(
      planDemoOwnerRestore({
        name: 'Daniel Ludwig',
        email: '',
        phone: '0917 555 0100',
        address: '',
      }),
    ).toBeNull()
  })
})
