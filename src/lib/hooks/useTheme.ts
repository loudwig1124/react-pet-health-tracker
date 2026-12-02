import { useSyncExternalStore } from 'react'

import {
  getResolvedTheme,
  getThemePreference,
  subscribeTheme,
  type ResolvedTheme,
  type ThemePreference,
} from '@/lib/theme'

const SERVER_PREFERENCE: ThemePreference = 'system'
const SERVER_RESOLVED: ResolvedTheme = 'light'

/**
 * The live theme preference. Both snapshots are primitives, so
 * `useSyncExternalStore` stays stable and the toggle re-renders on writes from
 * this tab, another tab, or an OS preference change while `system` is active.
 */
export function useTheme(): { preference: ThemePreference; resolved: ResolvedTheme } {
  const preference = useSyncExternalStore(
    subscribeTheme,
    getThemePreference,
    () => SERVER_PREFERENCE,
  )
  const resolved = useSyncExternalStore(subscribeTheme, getResolvedTheme, () => SERVER_RESOLVED)
  return { preference, resolved }
}
