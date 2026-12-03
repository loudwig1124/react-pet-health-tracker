import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  applyThemePreference,
  getResolvedTheme,
  getThemePreference,
  initTheme,
  nextThemePreference,
  parseThemePreference,
  resetThemeForTests,
  resolveTheme,
  saveThemePreference,
  subscribeTheme,
  themeToggleLabel,
} from '@/lib/theme'

function mockPrefersDark(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: query.includes('dark') ? matches : false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  })
}

function clearRootTheme(): void {
  const root = document.documentElement
  root.classList.remove('dark')
  delete root.dataset.theme
  delete root.dataset.themePreference
  root.style.colorScheme = ''
}

describe('theme preference (decision 8, 07 §4.5)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetThemeForTests()
    clearRootTheme()
    mockPrefersDark(false)
  })

  afterEach(() => {
    resetThemeForTests()
    clearRootTheme()
    vi.restoreAllMocks()
  })

  it('parses only the three known preferences, defaulting to system', () => {
    expect(THEME_PREFERENCES).toEqual(['system', 'light', 'dark'])
    expect(parseThemePreference('system')).toBe('system')
    expect(parseThemePreference('light')).toBe('light')
    expect(parseThemePreference('dark')).toBe('dark')
    expect(parseThemePreference(null)).toBe('system')
    expect(parseThemePreference(undefined)).toBe('system')
    expect(parseThemePreference('')).toBe('system')
    expect(parseThemePreference('sepia')).toBe('system')
  })

  it('resolves system against prefers-color-scheme and explicit choices win', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('one click writes the explicit opposite of the resolved appearance (t12)', () => {
    // The owner report: dark used to write `system`, which resolves back to
    // dark on a dark OS, so the first click repainted nothing.
    expect(nextThemePreference('dark')).toBe('light')
    expect(nextThemePreference('light')).toBe('dark')
    // `system` stays the first-run default; it is resolved before the click.
    expect(nextThemePreference(resolveTheme('system', true))).toBe('light')
    expect(nextThemePreference(resolveTheme('system', false))).toBe('dark')
  })

  it('every (preference, OS) pair changes the appearance in exactly one click', () => {
    for (const preference of THEME_PREFERENCES) {
      for (const prefersDark of [false, true]) {
        const resolved = resolveTheme(preference, prefersDark)
        const next = nextThemePreference(resolved)
        const context = `${preference} on a ${prefersDark ? 'dark' : 'light'} OS`
        expect(next, context).not.toBe('system')
        expect(resolveTheme(next, prefersDark), context).not.toBe(resolved)
      }
    }
  })

  it('names the next action in the toggle label and title, never `system`', () => {
    expect(themeToggleLabel('dark')).toBe('Switch to light theme')
    expect(themeToggleLabel('light')).toBe('Switch to dark theme')
    expect(themeToggleLabel(resolveTheme('system', true))).toBe('Switch to light theme')
    expect(themeToggleLabel(resolveTheme('system', false))).toBe('Switch to dark theme')
    for (const preference of THEME_PREFERENCES) {
      for (const prefersDark of [false, true]) {
        expect(themeToggleLabel(resolveTheme(preference, prefersDark))).not.toMatch(/system/i)
      }
    }
  })
})

describe('theme store (07 §4.5 — pre-paint safe)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetThemeForTests()
    clearRootTheme()
    mockPrefersDark(false)
  })

  afterEach(() => {
    resetThemeForTests()
    clearRootTheme()
    vi.restoreAllMocks()
  })

  it('uses one pet-health-namespaced key that the inline script can read', () => {
    expect(THEME_STORAGE_KEY).toBe('pet-health.theme.v1')
    expect(THEME_STORAGE_KEY.startsWith('pet-health.')).toBe(true)
  })

  it('persists the choice and applies the shadcn .dark class in the same tick', () => {
    const resolved = saveThemePreference('dark')

    expect(resolved).toBe('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.themePreference).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')

    saveThemePreference('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('defaults to system and follows the OS when nothing is stored', () => {
    mockPrefersDark(true)
    resetThemeForTests()

    expect(getThemePreference()).toBe('system')
    expect(initTheme()).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('applies the stored choice on init, before the shell renders', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light')
    mockPrefersDark(true)
    resetThemeForTests()

    expect(initTheme()).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(getResolvedTheme()).toBe('light')
  })

  it('applies a stored dark choice and notifies subscribers', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeTheme(listener)

    saveThemePreference('dark')
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
    saveThemePreference('light')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('persists the explicit choice a click writes, so a reload keeps it', () => {
    mockPrefersDark(true)
    resetThemeForTests()

    expect(getThemePreference()).toBe('system')
    const clicked = nextThemePreference(resolveTheme(getThemePreference(), true))
    expect(saveThemePreference(clicked)).toBe('light')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')

    // A reload re-reads the stored explicit choice instead of falling back to
    // the dark OS again — the same path the pre-paint script takes.
    resetThemeForTests()
    expect(initTheme()).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('picks up another tab writing the same key', () => {
    initTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }))

    expect(getThemePreference()).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('keeps explicit light overriding a dark OS preference', () => {
    mockPrefersDark(true)
    resetThemeForTests()

    expect(applyThemePreference('light')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('treats an unreadable/unknown stored value as system', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'midnight')
    resetThemeForTests()
    mockPrefersDark(true)

    expect(getThemePreference()).toBe('system')
    expect(initTheme()).toBe('dark')
  })
})
