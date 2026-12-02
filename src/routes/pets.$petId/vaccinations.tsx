/**
 * `/pets/:petId/vaccinations` — the scoped Vaccinations section (07 §3.3).
 * Same page as the household route with the pet fixed by the path.
 */
import { useParams } from 'react-router'

import { VaccinationsPage } from '@/routes/vaccinations/VaccinationsPage'

import { ScopedPetGuard } from './ScopedPetGuard'

export function Component() {
  const { petId = '' } = useParams<{ petId: string }>()
  return (
    <ScopedPetGuard>
      <VaccinationsPage petId={petId} />
    </ScopedPetGuard>
  )
}
