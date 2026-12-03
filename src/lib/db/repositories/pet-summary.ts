/**
 * Lightweight pet rows for the eager shell (pets sidebar, page headings, the
 * dashboard's quick-log picker).
 *
 * A read-model repository, like `household-status.ts` and `attention.ts`: it
 * only reads through Dexie and never validates/writes, so the eager shell can
 * show the per-pet worst status without pulling the entity repositories' zod
 * schemas. The status is the shared R1 rule (`currentDoses` +
 * `vaccinationDueStatus`) against the R4 local day — the same derivation the
 * `/pets` table and the dashboard counters use.
 */
import { todayKey } from '@/lib/rules/calendar'
import { DEFAULT_SETTINGS } from '@/lib/rules/settings'
import type { Pet, Vaccination, VaccinationDueStatus } from '@/lib/rules/types'
import { currentDoses, vaccinationDueStatus } from '@/lib/rules/vaccination-due'

import { db } from '../db'

export interface PetSummary {
  id: string
  name: string
  species: string
  /** The band's pet descriptor line (`Dog · Golden Retriever mix`). */
  breed: string | null
  /** The pet's worst current-dose status (R1/R4). */
  dueStatus: VaccinationDueStatus
  overdueDoses: number
  dueSoonDoses: number
}

function groupDosesByPet(doses: readonly Vaccination[]): Map<string, Vaccination[]> {
  const byPet = new Map<string, Vaccination[]>()
  for (const dose of doses) {
    const existing = byPet.get(dose.petId)
    if (existing === undefined) {
      byPet.set(dose.petId, [dose])
    } else {
      existing.push(dose)
    }
  }
  return byPet
}

/**
 * Pets sorted by name, case-insensitive (02 §3), with the R1/R4 status the
 * sidebar renders as its worst-status line and status dot.
 */
export async function listPetSummaries(
  windowDays: number = DEFAULT_SETTINGS.dueSoonWindowDays,
): Promise<PetSummary[]> {
  const [rows, doses] = await Promise.all([db.pet.toArray(), db.vaccination.toArray()])
  const today = todayKey(new Date())
  const byPet = groupDosesByPet(doses)

  return rows
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
    .map((pet: Pet) => {
      let overdueDoses = 0
      let dueSoonDoses = 0
      for (const dose of currentDoses(byPet.get(pet.id) ?? [])) {
        const status = vaccinationDueStatus(dose, today, windowDays)
        if (status === 'overdue') {
          overdueDoses += 1
        } else if (status === 'due_soon') {
          dueSoonDoses += 1
        }
      }
      const dueStatus: VaccinationDueStatus =
        overdueDoses > 0 ? 'overdue' : dueSoonDoses > 0 ? 'due_soon' : 'up_to_date'
      return {
        id: pet.id,
        name: pet.name,
        species: pet.species,
        breed: pet.breed,
        dueStatus,
        overdueDoses,
        dueSoonDoses,
      }
    })
}
