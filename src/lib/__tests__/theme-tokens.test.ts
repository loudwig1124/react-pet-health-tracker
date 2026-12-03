/// <reference types="node" />

import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

/**
 * The theme audit, expressed as a test (07 §4.4–§4.6).
 *
 * `src/styles/tokens.css` stays the only file with literal colour values. This
 * suite parses both blocks (`:root` light, `:root.dark` dark) and computes the
 * WCAG ratios the plan promises, so a dark refactor can never silently regress
 * the light palette and a new literal cannot sneak into a component.
 *
 * The two allowed literal sites are not app styling: the Progressive Blur mask
 * alphas are not colours (07 §4.1), and AppointmentCalendar's one shadow
 * literal is owned by the component colour sweep (07 §5 P1) — remove it from
 * the allowlist when that file moves to `--shadow-card`.
 */

const tokensPath = path.resolve(process.cwd(), 'src/styles/tokens.css')
const tokensCss = readFileSync(tokensPath, 'utf8')

function cssBlock(selector: string): string {
  const start = tokensCss.indexOf(selector)
  if (start < 0) {
    throw new Error(`tokens.css has no "${selector}" block`)
  }
  const open = tokensCss.indexOf('{', start)
  let depth = 0
  for (let index = open; index < tokensCss.length; index += 1) {
    const char = tokensCss[index]
    if (char === '{') {
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0) {
        return tokensCss.slice(open + 1, index)
      }
    }
  }
  throw new Error(`tokens.css "${selector}" block is not closed`)
}

function declarations(block: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const match of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/gu)) {
    const name = match[1]
    const value = match[2]
    if (name !== undefined && value !== undefined) {
      map.set(`--${name}`, value.trim())
    }
  }
  return map
}

function resolve(name: string, vars: Map<string, string>, depth = 0): string {
  const value = vars.get(name)
  if (value === undefined) {
    throw new Error(`token ${name} is not declared`)
  }
  const alias = value.match(/^var\(\s*(--[\w-]+)\s*\)$/u)
  if (alias?.[1] !== undefined && depth < 10) {
    return resolve(alias[1], vars, depth + 1)
  }
  return value
}

function hexToRgb(value: string): [number, number, number] {
  const hex = value.replace('#', '')
  const fixed = hex.length === 3 ? [...hex].map((char) => char + char).join('') : hex
  if (!/^[0-9a-f]{6}$/iu.test(fixed)) {
    throw new Error(`expected an opaque hex colour, got ${value}`)
  }
  return [0, 2, 4].map((index) => Number.parseInt(fixed.slice(index, index + 2), 16) / 255) as [
    number,
    number,
    number,
  ]
}

function luminance(value: string): number {
  const channels = hexToRgb(value).map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
}

function contrast(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (lighter + 0.05) / (darker + 0.05)
}

const lightVars = declarations(cssBlock(':root {'))
const darkVars = new Map([...lightVars, ...declarations(cssBlock(':root.dark {'))])

const themes = [
  { name: 'light', vars: lightVars },
  { name: 'dark', vars: darkVars },
] as const

const REQUIRED_TOKENS = [
  // Surfaces, ink, muted text, borders
  '--paper',
  '--surface',
  '--paper-raised',
  '--ink',
  '--secondary-text',
  '--hairline',
  '--background',
  '--foreground',
  '--card',
  '--muted-foreground',
  '--nav-link',
  '--border',
  '--input',
  '--ring',
  // Brand and semantic slots
  '--brand-accent',
  '--accent-soft',
  '--primary',
  '--primary-foreground',
  '--destructive',
  '--destructive-foreground',
  '--sidebar',
  '--sidebar-accent',
  '--sidebar-accent-foreground',
  // Status pairs + the text colour for solid fills
  '--status-overdue',
  '--status-overdue-soft',
  '--status-due-soon',
  '--status-due-soon-soft',
  '--status-up-to-date',
  '--status-up-to-date-soft',
  '--status-neutral',
  '--status-on',
  // Translucent / blur layers
  '--overlay',
  '--shadow-card',
  '--shadow-sticky',
  // Identity
  '--wordmark-pet',
  '--wordmark-log',
  '--mark-tile',
  '--mark-swoosh',
  '--mark-swoosh-alt',
] as const

describe('tokens.css declares the complete theme set (07 §4.4)', () => {
  it.each(themes)('$name declares every required token', ({ vars }) => {
    for (const token of REQUIRED_TOKENS) {
      expect(vars.has(token), `${token} is missing`).toBe(true)
    }
  })

  it('declares the native color-scheme per theme', () => {
    expect(cssBlock(':root {')).toMatch(/color-scheme:\s*light/u)
    expect(cssBlock(':root.dark {')).toMatch(/color-scheme:\s*dark/u)
  })
})

describe.each(themes)('$name keeps AA contrast (07 §4.4)', ({ name, vars }) => {
  function ratio(a: string, b: string): number {
    return contrast(resolve(a, vars), resolve(b, vars))
  }

  it('keeps body, secondary, brand and button text readable', () => {
    expect(ratio('--ink', '--paper')).toBeGreaterThanOrEqual(7)
    expect(ratio('--ink', '--surface')).toBeGreaterThanOrEqual(7)
    expect(ratio('--secondary-text', '--paper')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--secondary-text', '--surface')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--brand-accent', '--paper')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--brand-accent', '--surface')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--primary-foreground', '--brand-accent')).toBeGreaterThanOrEqual(4.5)
  })

  it('lifts the four band survivors exactly one step off muted, never to ink', () => {
    // nav 01 mitigation 2: the surviving links must not read disabled next to
    // the 24/600 title, but they stay clearly subordinate to the ink title.
    const link = ratio('--nav-link', '--paper')
    expect(link, 'survivor passes AA+ on paper').toBeGreaterThanOrEqual(7)
    expect(link, 'survivor is lifted off muted').toBeGreaterThan(
      ratio('--secondary-text', '--paper'),
    )
    expect(link, 'survivor never becomes the title ink').toBeLessThan(ratio('--ink', '--paper'))
  })

  it('keeps every semantic status chip readable on its fill, card and canvas', () => {
    const statuses = ['--status-overdue', '--status-due-soon', '--status-up-to-date'] as const
    for (const status of statuses) {
      expect(ratio(status, `${status}-soft`), `${status} on its soft fill`).toBeGreaterThanOrEqual(
        4.5,
      )
      expect(ratio(status, '--surface'), `${status} on card`).toBeGreaterThanOrEqual(4.5)
      expect(ratio(status, '--paper'), `${status} on canvas`).toBeGreaterThanOrEqual(4.5)
    }
    expect(ratio('--status-neutral', '--surface')).toBeGreaterThanOrEqual(4.5)
  })

  it('uses --status-on, not --primary-foreground, for text on solid fills', () => {
    expect(ratio('--status-on', '--status-overdue')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--status-on', '--status-due-soon')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--status-on', '--status-up-to-date')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--status-on', '--brand-accent')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--destructive-foreground', '--destructive')).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the wordmark legible: "Pet" at ink, "Log" at the accent', () => {
    expect(ratio('--wordmark-pet', '--sidebar')).toBeGreaterThanOrEqual(7)
    expect(ratio('--wordmark-log', '--sidebar')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--wordmark-log', '--surface')).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps both swooshes of the mark visible and distinguishable', () => {
    // The two stroke tones must never collapse into one shape.
    expect(ratio('--mark-swoosh', '--mark-tile')).toBeGreaterThanOrEqual(3)
    expect(ratio('--mark-swoosh-alt', '--mark-tile')).toBeGreaterThanOrEqual(3)
    expect(ratio('--mark-swoosh', '--mark-swoosh-alt')).toBeGreaterThanOrEqual(1.4)
    // In light the tile itself also clears the page; in dark the owner's
    // deep-green tile is only a subtle silhouette (a logo is exempt from
    // 1.4.11), so keep it visible against the canvas instead of demanding 3:1.
    expect(ratio('--mark-tile', '--paper')).toBeGreaterThanOrEqual(name === 'light' ? 3 : 1.4)
  })
})

describe('the dark palette is a complete surface set, not a tint (07 §4.2)', () => {
  const vars = darkVars
  const ratio = (a: string, b: string): number => contrast(resolve(a, vars), resolve(b, vars))

  it('separates canvas, card and raised surfaces enough to read the layers', () => {
    expect(ratio('--surface', '--paper')).toBeGreaterThanOrEqual(1.1)
    expect(ratio('--paper-raised', '--surface')).toBeGreaterThanOrEqual(1.1)
  })

  it('keeps the selected/soft layer distinct from the card it sits on', () => {
    expect(ratio('--accent-soft', '--surface')).toBeGreaterThanOrEqual(1.4)
    expect(ratio('--ink', '--accent-soft')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('--brand-accent', '--accent-soft')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('the light palette is unchanged (07 §4.4 "Light stays as-is")', () => {
  it('keeps the documented release-one values', () => {
    expect(resolve('--paper', lightVars)).toBe('#faf8f5')
    expect(resolve('--surface', lightVars)).toBe('#ffffff')
    expect(resolve('--ink', lightVars)).toBe('#1b1a18')
    expect(resolve('--brand-accent', lightVars)).toBe('#0e6b5f')
    expect(resolve('--status-overdue', lightVars)).toBe('#b3261e')
    expect(resolve('--status-due-soon', lightVars)).toBe('#a16000')
    expect(resolve('--status-up-to-date', lightVars)).toBe('#2f6b3f')
  })
})

describe('no colour literal leaks outside tokens.css (07 §4.6)', () => {
  const SRC = path.resolve(process.cwd(), 'src')
  const ALLOWED = new Set([
    // The Progressive Blur mask alphas are mask values, not colours (07 §4.1).
    'src/components/ui/magicui/progressive-blur.tsx',
  ])
  const COLOUR_LITERAL = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/iu
  const COLOUR_LITERAL_GLOBAL = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/giu

  function walk(directory: string): string[] {
    return readdirSync(directory).flatMap((entry) => {
      const absolute = path.join(directory, entry)
      if (statSync(absolute).isDirectory()) {
        return entry === '__tests__' ? [] : walk(absolute)
      }
      return /\.(?:ts|tsx|css)$/u.test(entry) ? [absolute] : []
    })
  }

  it('finds no hex/rgb/hsl literal in any component or module', () => {
    const offenders: string[] = []
    for (const file of walk(SRC)) {
      const relative = path.relative(process.cwd(), file).split(path.sep).join('/')
      if (relative === 'src/styles/tokens.css' || ALLOWED.has(relative)) {
        continue
      }
      const source = readFileSync(file, 'utf8')
      for (const match of source.matchAll(COLOUR_LITERAL_GLOBAL)) {
        offenders.push(`${relative}: ${match[0]}`)
      }
      // Guard the guard: the shared regex must stay in sync with the scan.
      expect(COLOUR_LITERAL.test('background: #ffffff;')).toBe(true)
    }
    expect(offenders).toEqual([])
  })
})

describe('the adopted shell keeps one focus style and no filled active state (nav 01 / D1)', () => {
  const indexCss = readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8')

  it('uses the app ring-2 as the only focus style, never a second outline', () => {
    const rule = /:focus-visible\s*\{[^}]*\}/u.exec(indexCss)?.[0] ?? ''
    expect(rule).toContain('@apply ring-ring ring-2')
    // The old global accent outline was the app's second focus language.
    expect(rule).not.toMatch(/outline:\s*\d/u)
    expect(indexCss).not.toMatch(/outline:\s*2px solid var\(--ring\)/u)
  })

  it('never paints a filled/leading-bar active nav item', () => {
    // The sidebar's old fill/leading-bar branch is gone for good.
    expect(indexCss).not.toMatch(/\.app-nav-item\[data-active/u)
    // A pet route marks the current section in the nav again (plan §1,
    // clarified), but the marker is the 2 px rule + weight — never a fill on
    // the item row itself (the ::after rule block is separate and allowed).
    expect(indexCss).not.toMatch(/\.app-topnav-item\[data-active='true'\]\s*\{[^}]*background/u)
  })
})
