/**
 * `/pets/:petId/appointments` — the scoped Appointments section (07 §3.3).
 *
 * It renders the same `AppointmentsPage` the household route uses, with the pet
 * fixed by the path; the URL keeps only the view state
 * (`?status=&view=&day=&sort=&dir=`). The lazy boundary is this module, so a
 * user who never opens a scoped section never downloads the table.
 */
import { useParams } from 'react-router'

import { AppointmentsPage } from '@/routes/appointments/AppointmentsPage'

import { ScopedPetGuard } from './ScopedPetGuard'

export function Component() {
  const { petId = '' } = useParams<{ petId: string }>()
  return (
    <ScopedPetGuard>
      <AppointmentsPage petId={petId} />
    </ScopedPetGuard>
  )
}
