/**
 * The one breakpoint (plan 13): the mobile frame renders **only** below 768 px,
 * so 767 is mobile and 768 is the committed desktop layout. The hook is a
 * `matchMedia('(max-width: 767px)')` subscription, not a resize listener, so the
 * test drives the media query the same way the browser does.
 */
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { MOBILE_MEDIA_QUERY, useIsMobile } from '@/lib/hooks/useIsMobile'

type ChangeListener = () => void

const SETUP_MATCH_MEDIA = window.matchMedia

/**
 * A width-driven `matchMedia` stub: it answers the real query strings the app
 * asks (the mobile one and anything else with `max-width`) from one width, and
 * fans a `change` event out to the hook's listener.
 */
function installViewport(initialWidth: number) {
  const listeners = new Set<ChangeListener>()
  let width = initialWidth

  function matches(query: string): boolean {
    const maxWidth = /\(max-width:\s*(\d+)px\)/u.exec(query)
    return maxWidth === null ? false : width <= Number(maxWidth[1])
  }

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList => {
      const list = {
        get matches() {
          return matches(query)
        },
        media: query,
        onchange: null,
        addEventListener: (type: string, listener: ChangeListener) => {
          if (type === 'change') {
            listeners.add(listener)
          }
        },
        removeEventListener: (type: string, listener: ChangeListener) => {
          if (type === 'change') {
            listeners.delete(listener)
          }
        },
        addListener: (listener: ChangeListener) => listeners.add(listener),
        removeListener: (listener: ChangeListener) => listeners.delete(listener),
        dispatchEvent: () => false,
      }
      return list as unknown as MediaQueryList
    },
  })

  return {
    resize(nextWidth: number): void {
      width = nextWidth
      // Copy first: a listener may unsubscribe while we iterate.
      for (const listener of [...listeners]) {
        listener()
      }
    },
    get listenerCount(): number {
      return listeners.size
    },
  }
}

afterEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: SETUP_MATCH_MEDIA,
  })
})

describe('useIsMobile — the additive 767/768 breakpoint (plan 13)', () => {
  it('is mobile below 768 and desktop from 768 up', () => {
    const viewport = installViewport(767)
    const { result } = renderHook(() => useIsMobile())

    expect(result.current).toBe(true)

    act(() => {
      viewport.resize(768)
    })
    expect(result.current).toBe(false)

    act(() => {
      viewport.resize(767)
    })
    expect(result.current).toBe(true)
  })

  it('holds the documented boundary at every width the app ships for', () => {
    const viewport = installViewport(1440)
    const { result } = renderHook(() => useIsMobile())

    for (const width of [360, 390, 767]) {
      act(() => {
        viewport.resize(width)
      })
      expect(result.current, `${width} px is mobile`).toBe(true)
    }

    for (const width of [768, 800, 900, 1024, 1280, 1440]) {
      act(() => {
        viewport.resize(width)
      })
      expect(result.current, `${width} px is the untouched desktop frame`).toBe(false)
    }
  })

  it('reads the single query the plan names', () => {
    expect(MOBILE_MEDIA_QUERY).toBe('(max-width: 767px)')
  })

  it('unsubscribes on unmount so a resize cannot update a gone tree', () => {
    const viewport = installViewport(390)
    const { unmount } = renderHook(() => useIsMobile())

    expect(viewport.listenerCount).toBe(1)
    unmount()
    expect(viewport.listenerCount).toBe(0)
  })

  it('falls back to the desktop frame when matchMedia is unavailable', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: undefined,
    })

    const { result } = renderHook(() => useIsMobile())

    expect(result.current).toBe(false)
  })
})
