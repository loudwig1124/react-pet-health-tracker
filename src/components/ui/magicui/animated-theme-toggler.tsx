/**
 * Animated theme toggler — vendored Magic UI component, adapted to PetLog.
 *
 * Magic UI's `AnimatedThemeToggler` is the light/dark button with a circular
 * reveal: the button's centre becomes the origin and the new frame grows as a
 * circle via the View Transitions API. The upstream implementation delegates the
 * state to `next-themes`; PetLog has no theme dependency, so it is controlled by
 * the app's own theme store (`src/lib/theme.ts`) instead. That keeps the one
 * pre-paint key the single source of truth and means this button never writes a
 * second localStorage format.
 *
 * Graceful degradation: no `document.startViewTransition` (or reduced motion)
 * flips the theme in the same tick with no clip and no error. The reveal CSS
 * lives in `src/index.css` (`::view-transition-old/new(root)` + `theme-circle`).
 */
import { Moon, Sun } from 'lucide-react'
import { useCallback, type MouseEvent } from 'react'

import { useTheme } from '@/lib/hooks/useTheme'
import { nextThemePreference, saveThemePreference, themeToggleLabel } from '@/lib/theme'
import { cn } from '@/lib/utils'

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown
}

/** The 400 ms reveal is motion; reduced motion swaps instantly (07 §4.5). */
const REVEAL_MS = 400

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export interface AnimatedThemeTogglerProps {
  className?: string
}

export function AnimatedThemeToggler({ className }: AnimatedThemeTogglerProps) {
  const { preference, resolved } = useTheme()
  const isDark = resolved === 'dark'
  // The t2 tri-state contract: system → light → dark → system. The icon shows
  // the resolved theme; the accessible name states what the click will select.
  const next = nextThemePreference(preference)

  const toggleTheme = useCallback(
    (event: MouseEvent<HTMLButtonElement>): void => {
      const viewDocument = document as ViewTransitionDocument

      if (prefersReducedMotion() || typeof viewDocument.startViewTransition !== 'function') {
        saveThemePreference(next)
        return
      }

      const rect = event.currentTarget.getBoundingClientRect()
      const x = rect.left + rect.width / 2
      const y = rect.top + rect.height / 2
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      )
      const root = document.documentElement
      root.style.setProperty('--theme-toggle-x', `${x}px`)
      root.style.setProperty('--theme-toggle-y', `${y}px`)
      root.style.setProperty('--theme-toggle-r', `${radius}px`)
      root.style.setProperty('--theme-toggle-duration', `${REVEAL_MS}ms`)

      viewDocument.startViewTransition(() => {
        saveThemePreference(next)
      })
    },
    [next],
  )

  return (
    <button
      type="button"
      data-testid="header-theme-toggle"
      aria-label={`Theme: ${preference === 'system' ? `system (${resolved})` : preference}`}
      aria-description={themeToggleLabel(preference)}
      title={`Theme: ${preference === 'system' ? `system (${resolved})` : preference}. ${themeToggleLabel(preference)}.`}
      onClick={toggleTheme}
      className={cn(
        'border-border bg-card hover:bg-muted focus-visible:ring-ring inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius)] border transition-colors duration-[var(--dur-fast)] focus-visible:ring-2 focus-visible:outline-none',
        className,
      )}
    >
      {isDark ? (
        <Sun aria-hidden="true" className="size-4" />
      ) : (
        <Moon aria-hidden="true" className="size-4" />
      )}
    </button>
  )
}
