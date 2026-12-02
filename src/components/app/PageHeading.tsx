import { useEffect, type ReactNode } from 'react'

import { PetAvatar } from '@/components/app/PetAvatar'
import { usePetSummaries } from '@/lib/hooks/usePetSummaries'
import { sectionLabel, type SectionKey } from '@/lib/shell'
import { cn } from '@/lib/utils'

/**
 * The one content heading (07 §3.1). The top nav carries the sections, so the
 * page owns its h1: title, optional pet avatar, one meta line and the primary
 * action slot. The same node is `page-title` for every route (the e2e readiness
 * signal) and updates `document.title` (`Bella — Vaccinations · PetLog`), which
 * used to come from route handles.
 */
export interface PageHeadingProps {
  /** Fallback title while the pet row is still loading, or for a non-pet page. */
  title?: string
  /** Scoped page: resolves the pet's name, avatar and section overline. */
  petId?: string | null
  /** The section this page renders; used for the overline and document title. */
  section?: SectionKey
  meta?: ReactNode
  actions?: ReactNode
  className?: string
  testId?: string
}

function documentTitle(title: string, section: SectionKey | null, petName: string | null): string {
  if (petName !== null && section !== null) {
    return `${petName} — ${sectionLabel(section)} · PetLog`
  }
  if (petName !== null) {
    return `${petName} · PetLog`
  }
  return `${title} · PetLog`
}

export function PageHeading({
  title,
  petId = null,
  section,
  meta,
  actions,
  className,
  testId = 'page-heading',
}: PageHeadingProps) {
  const pets = usePetSummaries()
  const pet = petId === null ? undefined : pets?.find((candidate) => candidate.id === petId)
  const visibleTitle = pet?.name ?? title ?? 'PetLog'
  const overline = pet !== undefined && section !== undefined ? sectionLabel(section) : null

  useEffect(() => {
    document.title = documentTitle(visibleTitle, section ?? null, pet?.name ?? null)
  }, [visibleTitle, section, pet?.name])

  return (
    <header
      data-testid={testId}
      className={cn('flex flex-wrap items-start justify-between gap-3', className)}
    >
      <div className="flex min-w-0 items-start gap-3">
        {pet === undefined ? null : <PetAvatar pet={pet} size="md" />}
        <div className="flex min-w-0 flex-col gap-1">
          {overline === null ? null : (
            <p className="text-overline text-muted-foreground" data-testid="page-section">
              {overline}
            </p>
          )}
          <h1 className="text-title truncate" data-testid="page-title">
            {visibleTitle}
          </h1>
          {meta === undefined || meta === null ? null : (
            <p className="text-small text-muted-foreground" data-testid="page-meta">
              {meta}
            </p>
          )}
        </div>
      </div>
      {actions === undefined || actions === null ? null : (
        <div data-testid="page-actions" className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  )
}
