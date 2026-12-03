import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AnimatedThemeToggler } from '@/components/ui/magicui/animated-theme-toggler'
import { THEME_STORAGE_KEY, initTheme, resetThemeForTests } from '@/lib/theme'

function matchMedia(reducedMotion: boolean, prefersDark = false): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: query.includes('prefers-reduced-motion')
          ? reducedMotion
          : query.includes('prefers-color-scheme: dark')
            ? prefersDark
            : false,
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

describe('Magic UI AnimatedThemeToggler (decision 8)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetThemeForTests()
    document.documentElement.classList.remove('dark')
    document.documentElement.style.colorScheme = ''
    Reflect.deleteProperty(document, 'startViewTransition')
    matchMedia(false)
  })

  afterEach(() => {
    resetThemeForTests()
    vi.restoreAllMocks()
  })

  it('is controlled by the app store and names the action the click performs', () => {
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')

    // Name, title and description all state the next action; the tri-state
    // vocabulary (`system`) is internal and never exposed to the user.
    expect(toggle).toHaveAccessibleName('Switch to dark theme')
    expect(toggle).toHaveAttribute('title', 'Switch to dark theme')
    expect(toggle).toHaveAttribute(
      'aria-description',
      'Switch to dark theme. Your choice is remembered in this browser.',
    )
    expect(toggle).not.toHaveAttribute('aria-pressed')
    expect(toggle.querySelector('.sr-only')).toBeNull()
    // 36 px target and keyboard reachable by being a real button.
    expect(toggle).toHaveClass('size-9')
    expect(toggle.tagName).toBe('BUTTON')
    expect(toggle).toHaveAttribute('type', 'button')
    // The icon shows the resolved theme (light → Moon).
    expect(toggle.querySelector('.lucide-moon')).not.toBeNull()
    expect(toggle.querySelector('.lucide-sun')).toBeNull()
  })

  it('flips the visible appearance on every click instead of cycling back to system', async () => {
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')
    expect(toggle).toHaveAccessibleName('Switch to dark theme')

    fireEvent.click(toggle)
    await waitFor(() => expect(toggle).toHaveAccessibleName('Switch to light theme'))
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(toggle.querySelector('.lucide-sun')).not.toBeNull()

    fireEvent.click(toggle)
    await waitFor(() => expect(toggle).toHaveAccessibleName('Switch to dark theme'))
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('flips instantly when the browser has no View Transitions API', async () => {
    render(<AnimatedThemeToggler />)
    fireEvent.click(screen.getByTestId('header-theme-toggle'))

    await waitFor(() =>
      expect(screen.getByTestId('header-theme-toggle')).toHaveAccessibleName(
        'Switch to light theme',
      ),
    )
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('uses the circle reveal when available and writes the origin/radius', async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    resetThemeForTests()
    const startViewTransition = vi.fn((callback: () => void) => {
      callback()
      return { finished: Promise.resolve() }
    })
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: startViewTransition,
    })

    render(<AnimatedThemeToggler />)
    expect(screen.getByTestId('header-theme-toggle')).toHaveAccessibleName('Switch to light theme')
    fireEvent.click(screen.getByTestId('header-theme-toggle'))

    await waitFor(() => expect(startViewTransition).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.getByTestId('header-theme-toggle')).toHaveAccessibleName(
        'Switch to dark theme',
      ),
    )
    const root = document.documentElement
    expect(root.style.getPropertyValue('--theme-toggle-x')).not.toBe('')
    expect(root.style.getPropertyValue('--theme-toggle-y')).not.toBe('')
    expect(root.style.getPropertyValue('--theme-toggle-r')).not.toBe('')
    expect(root.style.getPropertyValue('--theme-toggle-duration')).toBe('400ms')
    // dark → light: the explicit opposite of the resolved appearance.
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(root.classList.contains('dark')).toBe(false)
  })

  it('skips the reveal under prefers-reduced-motion (instant flip, no half-paint)', async () => {
    matchMedia(true)
    const startViewTransition = vi.fn()
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: startViewTransition,
    })

    render(<AnimatedThemeToggler />)
    fireEvent.click(screen.getByTestId('header-theme-toggle'))

    await waitFor(() => expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark'))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(startViewTransition).not.toHaveBeenCalled()
  })
})

/**
 * Owner report (t12): from dark, the button needed two clicks before the page
 * turned light. The old preference cycle was `system → light → dark → system`,
 * so the first click from dark wrote `system`, which resolves back to dark on a
 * dark OS — a click that changed nothing the user could see.
 *
 * These tests keep the pre-fix expectation visible in the file: the first one
 * fails on the old code at the localStorage assertion (it receives `system`).
 */
describe('one click always changes the appearance (owner report, t12)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetThemeForTests()
    document.documentElement.classList.remove('dark')
    document.documentElement.style.colorScheme = ''
    // Earlier view-transition tests define this seam on `document`; a leftover
    // stub would swallow the store write instead of flipping the theme.
    Reflect.deleteProperty(document, 'startViewTransition')
    matchMedia(false)
  })

  afterEach(() => {
    resetThemeForTests()
    vi.restoreAllMocks()
  })

  it('REPRO: dark on a dark OS — one click turns the page light instead of a dead system step', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    resetThemeForTests()
    matchMedia(false, true)

    initTheme() // the app boot + pre-paint script already applied the stored theme
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    fireEvent.click(toggle)

    // The click must write the explicit opposite of what is on screen.
    expect(
      window.localStorage.getItem(THEME_STORAGE_KEY),
      'the click stores the explicit opposite, not `system`',
    ).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(toggle).toHaveAccessibleName('Switch to dark theme')
  })

  it('from the system default on a dark OS, one click turns the page light', () => {
    matchMedia(false, true)

    initTheme() // the app boot + pre-paint script already applied the stored theme
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    fireEvent.click(toggle)

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(toggle).toHaveAccessibleName('Switch to dark theme')
  })

  it('from the system default on a light OS, one click turns the page dark', () => {
    matchMedia(false, false)

    initTheme() // the app boot + pre-paint script already applied the stored theme
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    fireEvent.click(toggle)

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(toggle).toHaveAccessibleName('Switch to light theme')
  })

  it('light → dark also needs exactly one click', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light')
    resetThemeForTests()
    matchMedia(false, false)

    initTheme() // the app boot + pre-paint script already applied the stored theme
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    fireEvent.click(toggle)

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(toggle).toHaveAccessibleName('Switch to light theme')
  })
})
