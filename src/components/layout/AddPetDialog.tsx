import { useState } from 'react'
import { useNavigate } from 'react-router'

import { PetFormDialog } from '@/components/app/PetFormDialog'
import { useCreatePet } from '@/lib/hooks/useCreatePet'
import { usePetsForPicker } from '@/lib/hooks/usePetsForPicker'
import { todayKey } from '@/lib/rules/calendar'
import type { PetDraft } from '@/lib/rules/types'

/**
 * The lazy Add-pet dialog behind the sidebar's Add pet action, which sits under
 * the last pet row and scrolls with the list (07 §3.1). It reuses the existing
 * `PetFormDialog` and the repository's
 * `createPet` — the only new behaviour is decision 3: a newly created pet
 * becomes the selected one, so the write navigates to `/pets/:newId`.
 */
export function AddPetDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const pets = usePetsForPicker() ?? []
  const createPet = useCreatePet()
  const [today] = useState(() => todayKey(new Date()))

  return (
    <PetFormDialog
      pet={null}
      existingPets={pets}
      today={today}
      onClose={onClose}
      onSubmit={async (draft: PetDraft) => {
        const pet = await createPet(draft)
        onClose()
        navigate(`/pets/${pet.id}`)
      }}
    />
  )
}
