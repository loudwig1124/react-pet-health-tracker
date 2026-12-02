/**
 * `/pets/:petId/records` — the scoped Health Records section (07 §3.3).
 * Same page as the household route with the pet fixed by the path.
 */
import { useParams } from 'react-router'

import { RecordsPage } from '@/routes/records/page'

import { ScopedPetGuard } from './ScopedPetGuard'

export function Component() {
  const { petId = '' } = useParams<{ petId: string }>()
  return (
    <ScopedPetGuard>
      <RecordsPage petId={petId} />
    </ScopedPetGuard>
  )
}
