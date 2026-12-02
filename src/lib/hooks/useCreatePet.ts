import { createPet } from '@/lib/db/repositories/pets'
import type { Pet, PetDraft } from '@/lib/rules/types'

/**
 * The create-pet write path as a hook, so layout components can open the pet
 * dialog without importing `@/lib/db/**` directly (the layer rule in
 * `.oxlintrc.json`). Decision 3 lives in the caller: a new pet is selected by
 * navigating to `/pets/:newId`.
 */
export function useCreatePet(): (draft: PetDraft) => Promise<Pet> {
  return createPet
}
