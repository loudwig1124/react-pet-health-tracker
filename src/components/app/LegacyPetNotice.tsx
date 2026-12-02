import { CircleAlert } from 'lucide-react'

import { useLegacyPetNotice } from '@/lib/hooks/useLegacyPetNotice'

/**
 * The visible fallback for a legacy `?pet=` bookmark whose pet no longer exists
 * (Q2): the household view still renders — never a 404 — and this line says why
 * the reader is not seeing a single pet.
 *
 * Renders nothing unless a household section's loader reported an unknown id.
 */
export function LegacyPetNotice() {
  const petId = useLegacyPetNotice()
  if (petId === null) {
    return null
  }

  return (
    <div
      data-testid="legacy-pet-notice"
      role="status"
      className="border-border bg-muted/60 text-small flex items-start gap-2 rounded-lg border px-3 py-2.5"
    >
      <CircleAlert aria-hidden="true" className="text-status-due-soon mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-medium">
          That pet link no longer matches a pet in this household.
        </span>{' '}
        <span className="text-muted-foreground">
          Showing every pet instead — choose one in the sidebar.
        </span>
        <span className="sr-only"> (legacy pet id: {petId})</span>
      </p>
    </div>
  )
}
