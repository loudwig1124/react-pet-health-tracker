/**
 * MERGE-01 guard.
 *
 * `cn()` is tailwind-merge: it does not know this project's custom `text-*`
 * size tokens, so it files them under the *colour* group. A single call that
 * carries both a size and a colour therefore drops the size silently —
 * `cn('text-caption text-muted-foreground')` renders 16px, not 12.
 *
 * The fix is the t27 pattern: keep the size in a plain className (or a
 * colour-free wrapper) and pass the colour through `cn()` separately. This
 * source check makes the shape impossible to reintroduce without a red test.
 */

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const SIZE_TOKENS = new Set([
  'text-caption',
  'text-small',
  'text-body',
  'text-heading',
  'text-title',
  'text-display',
  'text-overline',
  'text-stat',
  'text-kpi',
])

const COLOUR_TOKENS = new Set([
  'text-foreground',
  'text-muted-foreground',
  'text-primary',
  'text-destructive',
])

export interface MergeCollision {
  file: string
  line: number
  sizes: string[]
  colours: string[]
}

function isSize(token: string): boolean {
  return SIZE_TOKENS.has(token.split('/')[0] ?? '')
}

function isColour(token: string): boolean {
  const base = token.split('/')[0] ?? ''
  return COLOUR_TOKENS.has(base) || /^text-status-[a-z-]+$/.test(base)
}

/** Reads a quoted string starting at `start`; returns its text and the next index. */
function readQuoted(source: string, start: number): { text: string; end: number } {
  const quote = source[start]
  let i = start + 1
  let text = ''
  while (i < source.length) {
    const c = source[i]
    if (c === '\\') {
      text += source[i + 1] ?? ''
      i += 2
      continue
    }
    if (c === quote) return { text, end: i + 1 }
    text += c
    i += 1
  }
  return { text, end: i }
}

/**
 * Reads a template literal starting at `start`, collecting its literal parts
 * and skipping `${…}` expressions (nested templates included).
 */
function readTemplate(source: string, start: number): { texts: string[]; end: number } {
  const texts: string[] = []
  let part = ''
  let i = start + 1
  while (i < source.length) {
    const c = source[i]
    if (c === '\\') {
      part += source[i + 1] ?? ''
      i += 2
      continue
    }
    if (c === '`') {
      texts.push(part)
      return { texts, end: i + 1 }
    }
    if (c === '$' && source[i + 1] === '{') {
      texts.push(part)
      part = ''
      i += 2
      let depth = 1
      while (i < source.length && depth > 0) {
        const d = source[i]
        if (d === '\\') {
          i += 2
          continue
        }
        if (d === '"' || d === "'") {
          i = readQuoted(source, i).end
          continue
        }
        if (d === '`') {
          i = readTemplate(source, i).end
          continue
        }
        if (d === '{') depth += 1
        else if (d === '}') depth -= 1
        i += 1
      }
      continue
    }
    part += c
    i += 1
  }
  texts.push(part)
  return { texts, end: i }
}

/** Collects the class strings passed to the `cn(` call whose `(` is at `open`. */
function classStringsInCall(source: string, open: number): { strings: string[]; end: number } {
  const strings: string[] = []
  let depth = 1
  let i = open + 1
  while (i < source.length && depth > 0) {
    const c = source[i]
    if (c === '/' && source[i + 1] === '/') {
      const newline = source.indexOf('\n', i)
      if (newline < 0) break
      i = newline
      continue
    }
    if (c === '/' && source[i + 1] === '*') {
      const close = source.indexOf('*/', i + 2)
      i = close < 0 ? source.length : close + 2
      continue
    }
    if (c === '"' || c === "'") {
      const quoted = readQuoted(source, i)
      strings.push(quoted.text)
      i = quoted.end
      continue
    }
    if (c === '`') {
      const template = readTemplate(source, i)
      strings.push(...template.texts)
      i = template.end
      continue
    }
    if (c === '(' || c === '[' || c === '{') depth += 1
    else if (c === ')' || c === ']' || c === '}') depth -= 1
    i += 1
  }
  return { strings, end: i }
}

/** Every `cn(...)` in `source` that mixes a custom size token and a colour. */
export function findMergeCollisions(file: string, source: string): MergeCollision[] {
  const collisions: MergeCollision[] = []
  let i = 0
  while (i < source.length) {
    const c = source[i]
    if (c === '/' && source[i + 1] === '/') {
      const newline = source.indexOf('\n', i)
      if (newline < 0) break
      i = newline
      continue
    }
    if (c === '/' && source[i + 1] === '*') {
      const close = source.indexOf('*/', i + 2)
      i = close < 0 ? source.length : close + 2
      continue
    }
    if (c === '"' || c === "'") {
      i = readQuoted(source, i).end
      continue
    }
    if (c === '`') {
      i = readTemplate(source, i).end
      continue
    }
    const isCn =
      c === 'c' &&
      source[i + 1] === 'n' &&
      !/[\w$.[\]']/.test(source[i - 1] ?? '') &&
      !/[\w$]/.test(source[i + 2] ?? '')
    if (isCn) {
      let open = i + 2
      while (open < source.length && /\s/.test(source[open] ?? '')) open += 1
      if (source[open] === '(') {
        const { strings, end } = classStringsInCall(source, open)
        // Variant-prefixed classes merge in their own group, so `hover:text-*`
        // beside a size token is not a collision.
        const tokens = strings
          .flatMap((text) => text.split(/\s+/))
          .filter((token) => token !== '' && !token.includes(':'))
        const sizes = tokens.filter(isSize)
        const colours = tokens.filter(isColour)
        if (sizes.length > 0 && colours.length > 0) {
          collisions.push({
            file,
            line: source.slice(0, i).split('\n').length,
            sizes,
            colours,
          })
        }
        i = end
        continue
      }
    }
    i += 1
  }
  return collisions
}

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return tsxFiles(path)
    return entry.name.endsWith('.tsx') ? [path] : []
  })
}

describe('cn() size/colour guard (MERGE-01)', () => {
  it('never passes a custom text size and a colour through the same cn() call', () => {
    const files = tsxFiles(join(process.cwd(), 'src'))
    const collisions = files.flatMap((file) =>
      findMergeCollisions(relative(process.cwd(), file), readFileSync(file, 'utf8')),
    )
    const report = collisions
      .map(
        (collision) =>
          `${collision.file}:${collision.line} — ${collision.sizes.join(', ')} + ${collision.colours.join(', ')}`,
      )
      .join('\n')
    expect(
      collisions,
      collisions.length === 0
        ? ''
        : `tailwind-merge would drop the size token(s):\n${report}\n\nPut the size in a plain className (or a colour-free wrapper) and pass the colour separately.`,
    ).toEqual([])
  })
})
