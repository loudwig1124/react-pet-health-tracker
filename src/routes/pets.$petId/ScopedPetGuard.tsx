import { PawPrint } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'

import { EmptyState } from '@/components/app/EmptyState'
import { Button } from '@/components/ui/button'
import { usePetSummaries } from '@/lib/hooks/usePetSummaries'

/**
 * A scoped section needs an existing pet. The path can name a pet that was
 * deleted (or a typo), so every scoped route renders through this guard and
 * gets one clear state instead of an empty table with a stale heading.
 */
export function ScopedPetGuard({ children }: { children: ReactNode }) {
  const { petId = '' } = useParams<{ petId: string }>()
  const pets = usePetSummaries()

  if (pets !== undefined && !pets.some((pet) => pet.id === petId)) {
    return (
      <div data-testid="pet-section-missing">
        {/* Plan 09: the route owns the one h1, including this missing-pet state. */}
        <h1 data-testid="page-title" className="sr-only">
          Pet not found
        </h1>
        <EmptyState
          icon={<PawPrint aria-hidden="true" />}
          title="Pet not found"
          description="This pet is no longer in the household — it may have been deleted or the link may be out of date."
          action={
            <Button asChild>
              <Link to="/pets">Back to All pets</Link>
            </Button>
          }
        />
      </div>
    )
  }

  return <>{children}</>
}
