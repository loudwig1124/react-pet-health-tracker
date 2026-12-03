/**
 * Responsive dialog surface (plan 13 P2). The desktop render must be the
 * committed `DialogContent` byte-for-byte — same element, same props — and only
 * a `<768 px` viewport swaps in the bottom sheet. The sheet's geometry, sticky
 * footer and safe-area padding are measured in `e2e/mobile-cards.spec.ts`;
 * this test pins the render branch and the bottom side.
 */
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DialogSheetContent } from '@/components/ui/dialog-sheet'

function stubMatchMedia(mobile: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: mobile && query.includes('max-width: 767px'),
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

function renderSurface(): void {
  render(
    <Dialog open>
      <DialogSheetContent data-testid="probe">
        <DialogTitle>Dose actions</DialogTitle>
        <DialogDescription>Bella · Rabies</DialogDescription>
        <p>Body</p>
      </DialogSheetContent>
    </Dialog>,
  )
}

afterEach(() => {
  stubMatchMedia(false)
})

describe('DialogSheetContent', () => {
  it('renders the committed desktop DialogContent at ≥768 px', () => {
    stubMatchMedia(false)
    renderSurface()

    const probe = screen.getByTestId('probe')
    expect(probe).toHaveAttribute('data-slot', 'dialog-content')
    expect(probe).not.toHaveAttribute('data-sheet')
    expect(screen.getByRole('dialog')).toBe(probe)
  })

  it('renders a bottom sheet below 768 px', () => {
    stubMatchMedia(true)
    renderSurface()

    const probe = screen.getByTestId('probe')
    expect(probe).toHaveAttribute('data-slot', 'sheet-content')
    expect(probe).toHaveAttribute('data-side', 'bottom')
    expect(probe).toHaveAttribute('data-sheet', 'bottom')
    expect(screen.getByRole('dialog')).toBe(probe)
  })
})
