import { useLiveQuery } from 'dexie-react-hooks'

import { listPetSummaries, type PetSummary } from '@/lib/db/repositories/pet-summary'
import { DEFAULT_SETTINGS } from '@/lib/rules/settings'

/**
 * The live pet summary rows (name, species and the R1/R4 worst status) for the
 * eager shell. The window is a parameter so the sidebar follows the owner's
 * due-soon preference; a live query keeps every write reflected without a
 * manual refresh (R10).
 */
export function usePetSummaries(
  windowDays: number = DEFAULT_SETTINGS.dueSoonWindowDays,
): PetSummary[] | undefined {
  return useLiveQuery(() => listPetSummaries(windowDays), [windowDays], undefined)
}
