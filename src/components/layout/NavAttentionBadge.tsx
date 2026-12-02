import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAttentionCounts } from '@/lib/hooks/useAttentionCounts'
import { cn } from '@/lib/utils'

export type NavBadgeKind = 'vaccinations' | 'appointments'

export interface NavAttentionBadgeProps {
  kind: NavBadgeKind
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
export function NavAttentionBadge({ kind }: NavAttentionBadgeProps) {
  const attention = useAttentionCounts()
  if (attention === undefined) {
    return null
  }

  const overdueDoses = attention.attention.filter((dose) => dose.status === 'overdue').length
  const dueSoonDoses = attention.attention.filter((dose) => dose.status === 'due_soon').length
  const hasOverdue = overdueDoses > 0
  const count = kind === 'vaccinations' ? overdueDoses + dueSoonDoses : attention.todayVisits
  if (count === 0) {
    return null
  }

  const split =
    kind === 'vaccinations'
      ? `${overdueDoses} overdue · ${dueSoonDoses} due soon`
      : `${count} ${count === 1 ? 'visit' : 'visits'} booked today`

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
