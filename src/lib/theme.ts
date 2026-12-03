/**
 * Theme preference — `system | light | dark` (decision 8, 07 §4.5).
 *
 * Why this lives in localStorage rather than the household database: the theme
 * must be applied before the first paint, and IndexedDB is asynchronous, so a
 * household-stored theme would flash light → dark on every load. A single small
 * key is enough for the blocking inline script in `index.html` to read
 * synchronously, and it matches the density preference's pattern (a display
 * preference is not household data).
 *
 * Store contract (unchanged by t12): the first run has no key and therefore
 * resolves as `system`; an explicit choice (`light` or `dark`) is persisted and
 * wins over the OS on reload; the pre-paint script resolves the same tri-state
 * so there is no flash. What changed is only the click transition: it now
 * writes the explicit opposite of the appearance on screen, because writing
 * `system` from dark on a dark OS repainted dark and needed a second click.
 *
 * The `.dark` class on <html> is the shadcn/Tailwind v4 convention and the same
 * class `index.css` keys its `dark` variant on, so any class-based toggler
 * (including the Magic UI one) drives exactly the same switch.
 */

export const THEME_STORAGE_KEY = 'pet-health.theme.v1'

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const

export type ThemePreference = (typeof THEME_PREFERENCES)[number]
export type ResolvedTheme = 'light' | 'dark'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/* ----------------------------------------------------------------- parsing */

export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  return raw === 'light' || raw === 'dark' ? raw : 'system'
}

/** `system` asks the OS; an explicit choice always wins (no flash on reload). */
export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === 'system') {
    return prefersDark ? 'dark' : 'light'
  }
  return preference
}

/**
 * The preference one click writes: always the explicit opposite of the
 * appearance currently on screen, so a click never repaints the same look.
 *
 * `system` is still the stored first-run default and still resolves against the
 * OS, but it is no longer a stop on the click path. The old cycle ended
 * `dark → system`, and on a dark OS `system` resolves back to dark — the owner
 * report (t12) that one click appeared dead. Writing the opposite explicitly
 * also covers the first-run mirror case: `system` on a light OS would once
 * write `light` and repaint nothing.
 */
export function nextThemePreference(resolved: ResolvedTheme): ThemePreference {
  return resolved === 'dark' ? 'light' : 'dark'
}

/** Accessible name + title of the toggle: the action the next click performs. */
export function themeToggleLabel(resolved: ResolvedTheme): string {
  return resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
}

/* ------------------------------------------------------------------ system */

export function prefersDarkScheme(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  try {
    return window.matchMedia(DARK_QUERY).matches
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------- store */

type Listener = () => void

const listeners = new Set<Listener>()
let cached: ThemePreference | null = null
let detachGlobal: (() => void) | null = null

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') {
      return null
    }
    return window.localStorage
  } catch {
    // Private mode / storage-disabled browsers: the theme still works for this
    // session, it just cannot be remembered.
    return null
  }
}

function readStoredPreference(): ThemePreference {
  const store = storage()
  if (store === null) {
    return 'system'
  }
  try {
    return parseThemePreference(store.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'system'
  }
}

/** Current preference; the value is cached until a write or a storage event. */
export function getThemePreference(): ThemePreference {
  if (cached === null) {
    cached = readStoredPreference()
  }
  return cached
}

export function getResolvedTheme(): ResolvedTheme {
  return resolveTheme(getThemePreference(), prefersDarkScheme())
}

/**
 * Writes the class + dataset + native `color-scheme` on <html>. The dataset is
 * for CSS hooks (`<html data-theme="dark">`) while the class is what Tailwind's
 * `dark` variant reads — one state, both surfaces.
 */
export function applyThemePreference(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference, prefersDarkScheme())
  if (typeof document === 'undefined') {
    return resolved
  }
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.dataset.theme = resolved
  root.dataset.themePreference = preference
  root.style.colorScheme = resolved
  return resolved
}

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

/**
 * Attaches the cross-tab `storage` listener and the OS preference listener once.
 * The OS listener only acts while the preference is `system`, so an explicit
 * light choice is not overridden by a dark device.
 */
function attachGlobalListeners(): void {
  if (detachGlobal !== null || typeof window === 'undefined') {
    return
  }
  const onStorage = (event: StorageEvent): void => {
    if (event.key !== THEME_STORAGE_KEY) {
      return
    }
    cached = null
    applyThemePreference(getThemePreference())
    notify()
  }
  const onSystemChange = (): void => {
    if (getThemePreference() === 'system') {
      applyThemePreference('system')
      notify()
    }
  }
  const query = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null

  window.addEventListener('storage', onStorage)
  query?.addEventListener('change', onSystemChange)
  detachGlobal = () => {
    window.removeEventListener('storage', onStorage)
    query?.removeEventListener('change', onSystemChange)
    detachGlobal = null
  }
}

export function saveThemePreference(preference: ThemePreference): ResolvedTheme {
  cached = parseThemePreference(preference)
  const store = storage()
  if (store !== null) {
    try {
      store.setItem(THEME_STORAGE_KEY, cached)
    } catch {
      // Quota/private mode: keep the in-memory choice for this session.
    }
  }
  const resolved = applyThemePreference(cached)
  notify()
  return resolved
}

export function subscribeTheme(listener: Listener): () => void {
  listeners.add(listener)
  attachGlobalListeners()
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Re-applies the stored preference and starts the live listeners. The inline
 * script in `index.html` has already painted the right class; this keeps the
 * module in sync for the session.
 */
export function initTheme(): ResolvedTheme {
  attachGlobalListeners()
  return applyThemePreference(getThemePreference())
}

/** Test seam: drop the cache, listeners and global handlers without touching storage. */
export function resetThemeForTests(): void {
  detachGlobal?.()
  listeners.clear()
  cached = null
}
