import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAttentionCounts } from '@/lib/hooks/useAttentionCounts'
import { cn } from '@/lib/utils'

export type NavBadgeKind = 'vaccinations' | 'appointments'

export interface NavAttentionBadgeProps {
  kind: NavBadgeKind
  /**
   * The path's pet scope (plan 10). `null` = household, i.e. every pet. Both
   * badges count in scope, so the number always matches the page below.
   */
  petId?: string | null
  /** The scoped pet's name for the copy; `null` while the read is in flight. */
  scopeName?: string | null
}

const BADGE_BASE =
  'inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none tabular-nums'

function toneClass(kind: NavBadgeKind, hasOverdue: boolean): string {
  if (kind === 'appointments') {
    return 'bg-primary text-status-on'
  }
  return hasOverdue ? 'bg-status-overdue text-status-on' : 'bg-status-due-soon text-status-on'
}

/**
 * F2 relocated: the household attention counts live on the top-nav items
 * (`nav-badge-vaccinations` / `nav-badge-appointments`, same ids and tooltip
 * split), because the sidebar now answers "who", not "where". The badge counts
 * the **doses that need attention** (overdue + due soon, split in the tooltip);
 * appointments show today's visits. Zero renders nothing (05 F2).
 *
 * Lazy island: this component imports the R1/R4 derivation, so the top nav
 * mounts it behind its own Suspense boundary and the eager shell never pays for
 * the derivation (D8).
 */
export function NavAttentionBadge({
  kind,
  petId = null,
  scopeName = null,
}: NavAttentionBadgeProps) {
  const attention = useAttentionCounts(petId)
  if (attention === undefined) {
    return null
  }

  const overdueDoses = attention.attention.filter((dose) => dose.status === 'overdue').length
  const dueSoonDoses = attention.attention.filter((dose) => dose.status === 'due_soon').length
  const hasOverdue = overdueDoses > 0
  const count = kind === 'vaccinations' ? overdueDoses + dueSoonDoses : attention.upcomingVisits
  if (count === 0) {
    return null
  }

  // Plan 10: name the scope so the number is never ambiguous. On a pet route the
  // name arrives with the live pet read; hold the badge until then rather than
  // printing a generic placeholder.
  if (petId !== null && scopeName === null) {
    return null
  }
  const scopeLabel = petId === null ? 'Household' : scopeName
  const split =
    kind === 'vaccinations'
      ? `${scopeLabel} · ${overdueDoses} overdue · ${dueSoonDoses} due soon`
      : `${scopeLabel} · ${count} scheduled ${count === 1 ? 'visit' : 'visits'}`

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          data-testid={`nav-badge-${kind}`}
          data-count={count}
          title={split}
          aria-label={split}
          className={cn(BADGE_BASE, toneClass(kind, hasOverdue), 'cursor-default')}
        >
          <span aria-hidden="true">{count}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="center">
        <span data-testid={`nav-badge-${kind}-tooltip`}>{split}</span>
      </TooltipContent>
    </Tooltip>
  )
}
