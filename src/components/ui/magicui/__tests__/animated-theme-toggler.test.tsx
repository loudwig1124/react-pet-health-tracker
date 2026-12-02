import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AnimatedThemeToggler } from '@/components/ui/magicui/animated-theme-toggler'
import { THEME_STORAGE_KEY, resetThemeForTests } from '@/lib/theme'

function matchMedia(reducedMotion: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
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
    matchMedia(false)
  })

  afterEach(() => {
    resetThemeForTests()
    vi.restoreAllMocks()
  })

  it('is controlled by the app store and names the mode the click selects', () => {
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')

    // The accessible name states the current preference; the next action lives
    // in aria-description/title.
    expect(toggle).toHaveAccessibleName('Theme: system (light)')
    expect(toggle).toHaveAttribute('aria-description', 'Switch to light theme')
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

  it('cycles system → light → dark → system with a current-mode accessible name', async () => {
    render(<AnimatedThemeToggler />)
    const toggle = screen.getByTestId('header-theme-toggle')

    fireEvent.click(toggle)
    await waitFor(() => expect(toggle).toHaveAccessibleName('Theme: light'))
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    fireEvent.click(toggle)
    await waitFor(() => expect(toggle).toHaveAccessibleName('Theme: dark'))
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(toggle.querySelector('.lucide-sun')).not.toBeNull()

    fireEvent.click(toggle)
    await waitFor(() => expect(toggle).toHaveAccessibleName('Theme: system (light)'))
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('system')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('flips instantly when the browser has no View Transitions API', async () => {
    render(<AnimatedThemeToggler />)
    fireEvent.click(screen.getByTestId('header-theme-toggle'))

    await waitFor(() =>
      expect(screen.getByTestId('header-theme-toggle')).toHaveAccessibleName('Theme: light'),
    )
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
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
    expect(screen.getByTestId('header-theme-toggle')).toHaveAccessibleName('Theme: dark')
    fireEvent.click(screen.getByTestId('header-theme-toggle'))

    await waitFor(() => expect(startViewTransition).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.getByTestId('header-theme-toggle')).toHaveAccessibleName(
        'Theme: system (light)',
      ),
    )
    const root = document.documentElement
    expect(root.style.getPropertyValue('--theme-toggle-x')).not.toBe('')
    expect(root.style.getPropertyValue('--theme-toggle-y')).not.toBe('')
    expect(root.style.getPropertyValue('--theme-toggle-r')).not.toBe('')
    expect(root.style.getPropertyValue('--theme-toggle-duration')).toBe('400ms')
    // dark → system; with a light OS this resolves back to light.
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('system')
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

    await waitFor(() => expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light'))
    expect(startViewTransition).not.toHaveBeenCalled()
  })
})
