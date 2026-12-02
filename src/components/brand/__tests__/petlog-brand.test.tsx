import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PetLogMark } from '@/components/brand/PetLogMark'
import { PetLogWordmark } from '@/components/brand/PetLogWordmark'

describe('PetLogMark (decision 4, owner artwork)', () => {
  it('paints the owner-supplied asset rather than hand-fitted geometry', () => {
    render(<PetLogMark />)

    const mark = screen.getByTestId('petlog-mark')
    // Decorative next to the wordmark; the link carries the accessible name.
    expect(mark).toHaveAttribute('aria-hidden', 'true')
    expect(mark.style.backgroundImage).toContain('icon-192.png')
    // No vector path geometry lives in the component any more.
    expect(mark.querySelector('path')).toBeNull()
    expect(mark.querySelector('svg')).toBeNull()
  })

  it('renders at the requested size', () => {
    render(<PetLogMark size={20} />)
    const mark = screen.getByTestId('petlog-mark')
    expect(mark.style.width).toBe('20px')
    expect(mark.style.height).toBe('20px')
  })

  it('accepts a className for the host layout without changing the artwork', () => {
    render(<PetLogMark className="shrink-0" />)
    expect(screen.getByTestId('petlog-mark')).toHaveClass('shrink-0')
  })
})

describe('PetLogWordmark (decision 4)', () => {
  it('renders "Pet" light and "Log" bold in the second colour', () => {
    render(<PetLogWordmark />)

    const wordmark = screen.getByTestId('petlog-wordmark')
    expect(wordmark).toHaveTextContent('PetLog')

    const pet = screen.getByTestId('wordmark-pet')
    const log = screen.getByTestId('wordmark-log')
    expect(pet).toHaveTextContent('Pet')
    expect(log).toHaveTextContent('Log')
    expect(pet).toHaveClass('font-normal')
    expect(pet).toHaveClass('text-wordmark-pet')
    expect(log).toHaveClass('font-bold')
    expect(log).toHaveClass('text-wordmark-log')
  })

  it('uses the real font metrics — no stretched or skewed text', () => {
    render(<PetLogWordmark />)
    for (const part of [screen.getByTestId('wordmark-pet'), screen.getByTestId('wordmark-log')]) {
      expect(part.className).not.toMatch(/\bscale-|\bskew-|\btransform\b|\btranslate-/u)
      expect(part).not.toHaveAttribute('transform')
      expect(part.style.transform).toBe('')
    }
  })

  it('reads as one word and survives the 16–20 px nav size', () => {
    render(<PetLogWordmark className="text-[17px]" />)
    const wordmark = screen.getByTestId('petlog-wordmark')
    expect(wordmark).toHaveClass('text-[17px]')
    // No whitespace text node between the two spans.
    expect(wordmark.textContent).toBe('PetLog')
    expect(wordmark).toHaveAccessibleName('PetLog')
  })

  it('is a plain inline element so a parent link owns the target', () => {
    render(<PetLogWordmark />)
    expect(screen.getByTestId('petlog-wordmark').tagName).toBe('SPAN')
  })
})
