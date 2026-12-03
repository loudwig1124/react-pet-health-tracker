import { useSyncExternalStore } from 'react'

/**
 * The one mobile breakpoint (plan 13): the mobile frame renders below 768 px and
 * the committed desktop layout renders from 768 px up. Additive by construction
 * — the query only ever matches *narrower* than the desktop frame, so the
 * desktop path keeps its own code and its own widths.
 *
 * A media query, not `window.innerWidth`: `matchMedia` is what the browser
 * actually paints with, it follows pinch-zoom/OS scaling without a resize
 * listener, and it is the same primitive the theme store subscribes to.
 */
export const MOBILE_MEDIA_QUERY = '(max-width: 767px)'

function supportsMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
}

function subscribe(onChange: () => void): () => void {
  if (!supportsMatchMedia()) {
    return () => undefined
  }
  const query = window.matchMedia(MOBILE_MEDIA_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function isMobileNow(): boolean {
  if (!supportsMatchMedia()) {
    // No media queries: the desktop frame is the safe default (it is the one
    // that never depends on a touch viewport).
    return false
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches
}

/**
 * True while the viewport is narrower than 768 px. `useSyncExternalStore` keeps
 * the value a render-time read (no effect, no first-frame flash) and re-renders
 * exactly when the query flips.
 */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, isMobileNow, () => false)
}
