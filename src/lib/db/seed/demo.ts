import { todayKey } from '@/lib/rules/calendar'
import { DEFAULT_OWNER_NAME } from '@/lib/rules/constants'
/**
 * The opt-in demo household (02 R7, 06 M1, redesign decision 6) — Daniel
 * Ludwig's six pets, 40 vaccinations, 30 clinical notes, 24 visits on two
 * clinics and 60 everyday journal entries. Dates are relative to the seed
 * instant so the demo never looks stale.
 *
 * Ownership is the **fixed id lists** in `src/lib/rules/demo-ownership.ts`,
 * never an id range or the `demo-` prefix (bug D1). `createdAt` values are
 * strictly increasing in seed order so same-day dose tie-breaks are
 * deterministic (01 D6a).
 */
import {
  TOTAL_DEMO_ROWS,
  createDemoCreatedAt,
  demoAppointmentIds,
  demoHealthRecordIds,
  demoJournalEntryIds,
  demoPetIds,
  demoVaccinationIds,
  demoOwnerContact,
  demoOwnerPersonaName,
  planDemoOwnerRestore,
} from '@/lib/rules/demo-ownership'

import { db } from '../db'
import { OWNER_ID, ensureOwner } from '../repositories/owners'
import { toIsoInstant } from '../write-helpers'
import { buildDemoHousehold } from './demo-household'

export async function hasDemoData(): Promise<boolean> {
  return (
    (await db.pet
      .where('id')
      .anyOf([...demoPetIds])
      .count()) > 0
  )
}

/**
 * Inserts the demo household. Returns `true` when it seeded, `false` when demo
 * rows already exist (idempotent; dates are not refreshed on a no-op).
 */
export async function seedDemoHousehold(now: Date = new Date()): Promise<boolean> {
  if (await hasDemoData()) {
    return false
  }

  const owner = await ensureOwner(now)
  const today = todayKey(now)
  const seedIso = toIsoInstant(now)
  let rowIndex = 0
  const createdAt = () => createDemoCreatedAt(now, rowIndex++, TOTAL_DEMO_ROWS)

  // Content lives in `demo-household.ts`; ids and `createdAt` order here.
  const { pets, vaccinations, healthRecords, appointments, journal } = buildDemoHousehold({
    today,
    seedIso,
    createdAt,
  })

  await db.transaction(
    'rw',
    [db.owner, db.pet, db.vaccination, db.health_record, db.appointment, db.journal_entry],
    async () => {
      // Only an untouched placeholder is renamed; never a name the owner typed.
      if (owner.name === DEFAULT_OWNER_NAME) {
        await db.owner.update(OWNER_ID, {
          name: demoOwnerPersonaName,
          email: demoOwnerContact.email,
          phone: demoOwnerContact.phone,
          address: demoOwnerContact.address,
          updatedAt: seedIso,
        })
      }
      await db.pet.bulkAdd(pets)
      await db.vaccination.bulkAdd(vaccinations)
      await db.health_record.bulkAdd(healthRecords)
      await db.appointment.bulkAdd(appointments)
      await db.journal_entry.bulkAdd(journal)
    },
  )

  return true
}

/**
 * Removes exactly the demo rows. Owner rows survive: an appointment attached to
 * a demo pet becomes a Household visit, and the owner is restored to the
 * placeholder only when the demo persona is untouched (D5/D11 parity).
 */
export async function clearDemoHousehold(now: Date = new Date()): Promise<void> {
  const nowIso = toIsoInstant(now)
  await db.transaction(
    'rw',
    [db.owner, db.pet, db.vaccination, db.health_record, db.appointment, db.journal_entry],
    async () => {
      // Keep user-created visits that happen to reference a demo pet.
      await db.appointment
        .where('petId')
        .anyOf([...demoPetIds])
        .modify({ petId: null, updatedAt: nowIso })
      await db.appointment.bulkDelete([...demoAppointmentIds])

      // Pet cascade for demo pets (covers user rows attached to a demo pet).
      await db.journal_entry
        .where('petId')
        .anyOf([...demoPetIds])
        .delete()
      await db.health_record
        .where('petId')
        .anyOf([...demoPetIds])
        .delete()
      await db.vaccination
        .where('petId')
        .anyOf([...demoPetIds])
        .delete()

      // Exact-id deletion for any demo row not attached to a demo pet.
      await db.journal_entry.bulkDelete([...demoJournalEntryIds])
      await db.health_record.bulkDelete([...demoHealthRecordIds])
      await db.vaccination.bulkDelete([...demoVaccinationIds])
      await db.pet.bulkDelete([...demoPetIds])

      const owner = await db.owner.get(OWNER_ID)
      if (owner !== undefined) {
        const restore = planDemoOwnerRestore(owner)
        if (restore !== null) {
          await db.owner.update(OWNER_ID, { ...restore, updatedAt: nowIso })
        }
      }
    },
  )
}
