import { describe, expect, it } from 'vitest'

import indexHtml from '../../../index.html?raw'

/**
 * Identity contract at the document level (07 §1.8, §4.5):
 * - the browser title/description say PetLog and nothing user-visible says
 *   "Pet Health Tracker";
 * - the two-swoosh icon ships in the sizes a browser asks for;
 * - one blocking inline script applies the stored theme before first paint, so
 *   the page never flashes the wrong theme.
 */

describe('index.html identity', () => {
  it('names the product PetLog in the title and description', () => {
    expect(indexHtml).toMatch(/<title>PetLog<\/title>/u)
    expect(indexHtml).toMatch(/<meta\s+name="description"\s+content="[^"]*PetLog/iu)
    expect(indexHtml).not.toMatch(/Pet Health Tracker/u)
  })

  it('links the mark at the sizes the browser needs', () => {
    expect(indexHtml).toMatch(/rel="icon"[^>]*sizes="32x32"[^>]*href="[^"]*favicon-32\.png"/u)
    expect(indexHtml).toMatch(
      /rel="apple-touch-icon"[^>]*sizes="180x180"[^>]*href="[^"]*apple-touch-icon\.png"/u,
    )
    expect(indexHtml).toMatch(/rel="manifest"[^>]*href="[^"]*site\.webmanifest"/u)
  })

  it('declares a theme colour for both native colour schemes', () => {
    expect(indexHtml).toMatch(/name="theme-color"[^>]*media="\(prefers-color-scheme: light\)"/u)
    expect(indexHtml).toMatch(/name="theme-color"[^>]*media="\(prefers-color-scheme: dark\)"/u)
  })
})

describe('pre-paint theme bootstrap (07 §4.5)', () => {
  const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/u)?.[1] ?? ''

  it('runs blocking in <head>, before the module script and the app', () => {
    const inlineIndex = indexHtml.indexOf('<script>')
    const moduleIndex = indexHtml.indexOf('<script type="module"')
    expect(script).not.toBe('')
    expect(inlineIndex).toBeGreaterThan(indexHtml.indexOf('<head>'))
    expect(moduleIndex).toBeGreaterThan(inlineIndex)
  })

  it('reads the one stored key synchronously and resolves system from the OS', () => {
    expect(script).toContain('pet-health.theme.v1')
    expect(script).toContain('prefers-color-scheme: dark')
    expect(script).toContain("classList.toggle('dark'")
    expect(script).toContain('colorScheme')
  })

  it('is exception-safe: blocked storage falls back to the system preference', () => {
    expect(script).toMatch(/try\s*\{/u)
    expect(script).toMatch(/catch/u)
  })
})
