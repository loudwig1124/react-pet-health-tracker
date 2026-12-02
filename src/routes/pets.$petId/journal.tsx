/**
 * `/pets/:petId/journal` — the scoped Journal section (07 §3.3).
 * Same page as the household route with the pet fixed by the path.
 */
import { useParams } from 'react-router'

import { JournalPage } from '@/routes/journal/JournalPage'

import { ScopedPetGuard } from './ScopedPetGuard'

export function Component() {
  const { petId = '' } = useParams<{ petId: string }>()
  return (
    <ScopedPetGuard>
      <JournalPage petId={petId} />
    </ScopedPetGuard>
  )
}
