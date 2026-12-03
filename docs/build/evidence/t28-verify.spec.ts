/**
 * TEMPORARY verification harness for task t28 (KPI strip emphasis + caption
 * grammar). Run once with `--grep @t28` against the fresh preview build, then
 * removed; the PNGs and JSON stay under docs/build/. It reads the rendered strip
 * in both themes and measures the number, caption, arrow and tone behaviour.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { openApp } from './support/app'
import { expect, test } from './support/fixtures'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

type Theme = 'light' | 'dark'
const CELL_IDS = ['counter-pets', 'counter-overdue', 'counter-due-soon', 'counter-visits'] as const
const CAPTIONS = [
  'Pets in the household',
  'Pets with a past-due dose',
  'Pets due within the 30-day window',
  'Visits booked Mon–Sun',
] as const

const VALUE_COLOURS: Record<Theme, string[]> = {
  light: ['rgb(27, 26, 24)', 'rgb(179, 38, 30)', 'rgb(161, 96, 0)', 'rgb(14, 107, 95)'],
  dark: ['rgb(244, 241, 236)', 'rgb(255, 122, 112)', 'rgb(242, 178, 78)', 'rgb(87, 199, 182)'],
}
const MUTED: Record<Theme, string> = {
  light: 'rgb(107, 102, 96)',
  dark: 'rgb(169, 163, 155)',
}
const CARD: Record<Theme, string> = {
  light: 'rgb(255, 255, 255)',
  dark: 'rgb(29, 34, 39)',
}

interface Frame {
  file: string
  width: number
  height: number
}
const frames: Frame[] = []

function pngSize(file: string): { width: number; height: number } {
  const buffer = readFileSync(file)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

async function shot(page: Page, file: string): Promise<void> {
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })
  frames.push({ file, ...pngSize(path.join(SHOTS, file)) })
}

async function shotElement(page: Page, selector: string, file: string): Promise<void> {
  await page.waitForTimeout(250)
  await page.locator(selector).screenshot({
    path: path.join(SHOTS, file),
    animations: 'disabled',
  })
  frames.push({ file, ...pngSize(path.join(SHOTS, file)) })
}

async function seedDemo(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByTestId('first-run')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('first-run-sample').click()
  await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('[data-testid^="sidebar-pet-"]')).toHaveCount(6)
  await expect(page.locator('[data-testid^="toast-"]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
  await page.waitForTimeout(400)
}

async function setTheme(page: Page, theme: Theme): Promise<void> {
  await page.evaluate((value) => window.localStorage.setItem('pet-health.theme.v1', value), theme)
  await page.reload()
  await expect(page.getByTestId('app-shell')).toBeVisible()
  if (theme === 'dark') {
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  } else {
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
  }
  await page.waitForTimeout(350)
}

async function blur(page: Page): Promise<void> {
  await page.evaluate(() => {
    const active = document.activeElement
    if (active instanceof HTMLElement) {
      active.blur()
    }
  })
}

async function tabTo(page: Page, testId: string, max = 160): Promise<number> {
  for (let presses = 1; presses <= max; presses += 1) {
    await page.keyboard.press('Tab')
    const current = await page.evaluate(
      () => (document.activeElement as HTMLElement | null)?.getAttribute('data-testid') ?? null,
    )
    if (current === testId) {
      return presses
    }
  }
  throw new Error(`Tab never reached [data-testid="${testId}"] within ${max} presses`)
}

interface StripFacts {
  theme: string
  viewport: number
  strip: { top: number; bottom: number; left: number; right: number; background: string }
  cells: {
    id: string
    value: {
      text: string
      fontSize: string
      fontWeight: string
      numeric: string
      colour: string
      contrast: number
      height: number
    }
    label: {
      text: string
      fontSize: string
      fontWeight: string
      transform: string
      colour: string
      contrast: number
    }
    caption: {
      text: string
      fontSize: string
      colour: string
      contrast: number
      clientWidth: number
      scrollWidth: number
      clientHeight: number
      lineHeight: number
    }
    rect: { top: number; height: number; width: number }
    overflowX: number
    overflowY: number
    arrows: { count: number; opacity: string; className: string }[]
  }[]
  uniqueTops: number[]
  forecast: { top: number; visible: boolean } | null
  rhythm: { top: number; visible: boolean } | null
  greetingRow: { containsQuickLog: boolean; sameRow: boolean; greetingFontSize: string } | null
  documentOverflow: number
}

async function stripFacts(page: Page): Promise<StripFacts> {
  return page.evaluate((cellIds) => {
    const parse = (value: string): [number, number, number] => {
      const parts = value.match(/[\d.]+/gu) ?? []
      return [Number(parts[0] ?? 0), Number(parts[1] ?? 0), Number(parts[2] ?? 0)]
    }
    const linear = (channel: number): number => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    }
    const luminance = (rgb: [number, number, number]): number =>
      0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2])
    const contrast = (a: string, b: string): number => {
      const la = luminance(parse(a))
      const lb = luminance(parse(b))
      return Math.round(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)) * 100) / 100
    }
    const strip = document.querySelector<HTMLElement>('[data-testid="dashboard-counters"]')
    if (strip === null) {
      throw new Error('KPI strip missing')
    }
    const background = getComputedStyle(strip).backgroundColor
    const cells = cellIds.map((id) => {
      const cell = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
      const value = document.querySelector<HTMLElement>(`[data-testid="${id}-value"]`)
      const label = document.querySelector<HTMLElement>(`[data-testid="${id}-label"]`)
      const caption = cell?.querySelector<HTMLElement>('span.text-caption') ?? null
      if (cell === null || value === null || label === null || caption === null) {
        throw new Error(`KPI cell ${id} incomplete`)
      }
      const valueStyle = getComputedStyle(value)
      const labelStyle = getComputedStyle(label)
      const captionStyle = getComputedStyle(caption)
      const rect = cell.getBoundingClientRect()
      return {
        id,
        value: {
          text: (value.textContent ?? '').trim(),
          fontSize: valueStyle.fontSize,
          fontWeight: valueStyle.fontWeight,
          numeric: valueStyle.fontVariantNumeric,
          colour: valueStyle.color,
          contrast: contrast(valueStyle.color, background),
          height: value.getBoundingClientRect().height,
        },
        label: {
          text: (label.textContent ?? '').trim(),
          fontSize: labelStyle.fontSize,
          fontWeight: labelStyle.fontWeight,
          transform: labelStyle.textTransform,
          colour: labelStyle.color,
          contrast: contrast(labelStyle.color, background),
        },
        caption: {
          text: (caption.textContent ?? '').trim(),
          fontSize: captionStyle.fontSize,
          colour: captionStyle.color,
          contrast: contrast(captionStyle.color, background),
          clientWidth: caption.clientWidth,
          scrollWidth: caption.scrollWidth,
          clientHeight: caption.clientHeight,
          lineHeight: Number.parseFloat(captionStyle.lineHeight),
        },
        rect: { top: Math.round(rect.top), height: Math.round(rect.height), width: Math.round(rect.width) },
        overflowX: cell.scrollWidth - cell.clientWidth,
        overflowY: cell.scrollHeight - cell.clientHeight,
        arrows: [...cell.querySelectorAll<SVGElement>('svg')].map((arrow) => ({
          count: cell.querySelectorAll('svg').length,
          opacity: getComputedStyle(arrow).opacity,
          className: arrow.getAttribute('class') ?? '',
        })),
      }
    })
    const forecast = document.querySelector<HTMLElement>('[data-testid="due-forecast"]')
    const rhythm = document.querySelector<HTMLElement>('[data-testid="logging-rhythm"]')
    const greetingRow = document.querySelector<HTMLElement>('[data-testid="dashboard-greeting-row"]')
    const greeting = document.querySelector<HTMLElement>('[data-testid="dashboard-greeting"]')
    const quickLog = document.querySelector<HTMLElement>('[aria-label="Quick log"]')
    const greetingRect = greeting?.getBoundingClientRect()
    const quickRect = quickLog?.getBoundingClientRect()
    return {
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      viewport: window.innerWidth,
      strip: {
        top: Math.round(strip.getBoundingClientRect().top),
        bottom: Math.round(strip.getBoundingClientRect().bottom),
        left: Math.round(strip.getBoundingClientRect().left),
        right: Math.round(strip.getBoundingClientRect().right),
        background,
      },
      cells,
      uniqueTops: [...new Set(cells.map((cell) => cell.rect.top))].sort((a, b) => a - b),
      forecast:
        forecast === null
          ? null
          : {
              top: Math.round(forecast.getBoundingClientRect().top),
              visible: forecast.offsetParent !== null,
            },
      rhythm:
        rhythm === null
          ? null
          : {
              top: Math.round(rhythm.getBoundingClientRect().top),
              visible: rhythm.offsetParent !== null,
            },
      greetingRow:
        greetingRow === null
          ? null
          : {
              containsQuickLog: quickLog !== null && greetingRow.contains(quickLog),
              sameRow:
                greetingRect !== undefined &&
                quickRect !== undefined &&
                quickRect.top < greetingRect.bottom &&
                quickRect.bottom > greetingRect.top &&
                quickRect.left > greetingRect.right,
              greetingFontSize: greeting === null ? '' : getComputedStyle(greeting).fontSize,
            },
      documentOverflow:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  }, [...CELL_IDS])
}

function assertStrip(facts: StripFacts, theme: Theme, context: string): void {
  expect(facts.theme, `${context}: theme`).toBe(theme)
  expect(facts.strip.background, `${context}: strip on the card surface`).toBe(CARD[theme])
  expect(facts.cells.map((cell) => cell.caption.text), `${context}: agreed caption copy`).toEqual([
    ...CAPTIONS,
  ])
  expect(facts.cells.map((cell) => cell.label.text), `${context}: labels`).toEqual([
    'Pets',
    'Overdue',
    'Due soon',
    'Visits this week',
  ])
  for (const [index, cell] of facts.cells.entries()) {
    expect(cell.value.fontSize, `${context}/${cell.id}: value ≥40px`).toBe('40px')
    expect(cell.value.fontWeight, `${context}/${cell.id}: value 700`).toBe('700')
    expect(cell.value.numeric, `${context}/${cell.id}: tabular figures`).toBe('tabular-nums')
    expect(
      Number.parseFloat(cell.value.fontSize),
      `${context}/${cell.id}: number is the loudest text`,
    ).toBeGreaterThan(Number.parseFloat(cell.label.fontSize))
    expect(
      Number.parseFloat(cell.value.fontSize),
      `${context}/${cell.id}: number louder than caption`,
    ).toBeGreaterThan(Number.parseFloat(cell.caption.fontSize))
    expect(cell.value.colour, `${context}/${cell.id}: tone colour`).toBe(
      VALUE_COLOURS[theme][index],
    )
    expect(cell.value.contrast, `${context}/${cell.id}: value AA`).toBeGreaterThanOrEqual(4.5)
    expect(cell.label.colour, `${context}/${cell.id}: label muted`).toBe(MUTED[theme])
    expect(cell.label.contrast, `${context}/${cell.id}: label AA`).toBeGreaterThanOrEqual(4.5)
    expect(cell.caption.colour, `${context}/${cell.id}: caption muted`).toBe(MUTED[theme])
    expect(cell.caption.contrast, `${context}/${cell.id}: caption AA`).toBeGreaterThanOrEqual(4.5)
    expect(cell.caption.scrollWidth, `${context}/${cell.id}: caption not clipped`).toBeLessThanOrEqual(
      cell.caption.clientWidth,
    )
    expect(
      cell.caption.clientHeight,
      `${context}/${cell.id}: caption does not wrap`,
    ).toBeLessThanOrEqual(Math.ceil(cell.caption.lineHeight * 1.5))
    expect(cell.overflowX, `${context}/${cell.id}: no horizontal overflow`).toBeLessThanOrEqual(1)
    expect(cell.overflowY, `${context}/${cell.id}: no vertical overflow`).toBeLessThanOrEqual(1)
    expect(cell.arrows.length, `${context}/${cell.id}: hover arrow present`).toBe(1)
    expect(cell.arrows[0]?.opacity, `${context}/${cell.id}: arrow hidden at rest`).toBe('0')
    expect(cell.arrows[0]?.className, `${context}/${cell.id}: arrow keeps hover`).toContain(
      'group-hover',
    )
    expect(cell.arrows[0]?.className, `${context}/${cell.id}: arrow keeps focus`).toContain(
      'group-focus-visible',
    )
  }
  // No caption repeats a value or the old dose count; one grammar.
  for (const caption of facts.cells.map((cell) => cell.caption.text)) {
    expect(caption, `${context}: no old dose-count detail`).not.toMatch(/\d+\s+doses?\s+past-due/iu)
    expect(caption, `${context}: one caption shape`).toMatch(
      /^(Pets (in the household|with a past-due dose|due within the .+-day window)|Visits booked )/u,
    )
  }
  expect(facts.documentOverflow, `${context}: no page overflow`).toBeLessThanOrEqual(1)
}

test.describe('@t28 KPI strip', () => {
  test('number emphasis, captions and tone contrast in both themes at 1440', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = {}

    for (const theme of ['light', 'dark'] as const) {
      if (theme === 'dark') {
        await setTheme(page, 'dark')
      }
      await openApp(page, '/')
      await expect(page.getByTestId('dashboard-counters')).toBeVisible()
      await page.waitForTimeout(450)
      const facts = await stripFacts(page)
      evidence[theme] = facts
      assertStrip(facts, theme, `${theme} 1440`)

      // one row at 1440, cell height measured
      expect(facts.uniqueTops, `${theme}: four cells on one row`).toHaveLength(1)
      expect(facts.cells[0]?.rect.height, `${theme}: strip cell height`).toBe(100)
      // context: forecast + rhythm below the strip, quick log on the greeting row
      expect(facts.forecast?.visible, `${theme}: forecast visible`).toBe(true)
      expect(facts.rhythm?.visible, `${theme}: rhythm visible`).toBe(true)
      expect(facts.forecast?.top, `${theme}: forecast below strip`).toBeGreaterThan(
        facts.strip.bottom - 1,
      )
      expect(facts.rhythm?.top, `${theme}: rhythm below strip`).toBeGreaterThan(
        facts.strip.bottom - 1,
      )
      expect(facts.greetingRow?.containsQuickLog, `${theme}: quick log in greeting row`).toBe(true)
      expect(facts.greetingRow?.sameRow, `${theme}: quick log same row`).toBe(true)
      expect(facts.greetingRow?.greetingFontSize, `${theme}: greeting stays 28px`).toBe('28px')

      await shot(page, `t28-home-1440-${theme}.png`)
      await shotElement(page, '[data-testid="dashboard-counters"]', `t28-strip-1440-${theme}.png`)
    }

    writeFileSync(path.join(EVIDENCE, 'verify-t28-strip.json'), JSON.stringify(evidence, null, 2))
  })

  test('1024 and 900: 2×2, nothing clips, wraps or overflows', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = {}

    for (const [width, height] of [
      [1024, 768],
      [900, 800],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openApp(page, '/')
      await expect(page.getByTestId('dashboard-counters')).toBeVisible()
      await page.waitForTimeout(400)
      const facts = await stripFacts(page)
      evidence[`${width}`] = facts
      assertStrip(facts, 'light', `${width}`)
      expect(facts.uniqueTops, `${width}: approved 2×2 strip`).toHaveLength(2)
      expect(facts.cells[0]?.rect.height, `${width}: cell height`).toBeGreaterThanOrEqual(90)
      await shot(page, `t28-home-${width}-light.png`)
      await shotElement(page, '[data-testid="dashboard-counters"]', `t28-strip-${width}-light.png`)
    }

    writeFileSync(
      path.join(EVIDENCE, 'verify-t28-responsive.json'),
      JSON.stringify(evidence, null, 2),
    )
  })

  test('hover and keyboard focus reveal the arrow; frames captured', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = {}

    const arrowOpacity = async (id: string): Promise<string | null> =>
      page.evaluate((cellId) => {
        const cell = document.querySelector(`[data-testid="${cellId}"]`)
        const arrow = cell?.querySelector('svg')
        return arrow === null || arrow === undefined ? null : getComputedStyle(arrow).opacity
      }, id)

    // hidden at rest in every cell
    for (const id of CELL_IDS) {
      expect(await arrowOpacity(id), `${id}: hidden at rest`).toBe('0')
    }

    // hover each cell in turn → arrow visible
    const hoverOpacities: Record<string, string | null> = {}
    for (const id of CELL_IDS) {
      await page.getByTestId(id).hover()
      await page.waitForTimeout(250)
      hoverOpacities[id] = await arrowOpacity(id)
      expect(hoverOpacities[id], `${id}: arrow on hover`).toBe('1')
    }
    await page.getByTestId('counter-overdue').hover()
    await page.waitForTimeout(250)
    await shot(page, 't28-hover-1440-light.png')
    evidence.hover = hoverOpacities

    // keyboard focus → arrow visible (move the pointer away first)
    await page.mouse.move(0, 0)
    await blur(page)
    const presses = await tabTo(page, 'counter-overdue')
    await page.waitForTimeout(250)
    const focus = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      if (active === null) {
        return null
      }
      const arrow = active.querySelector('svg')
      const style = getComputedStyle(active)
      return {
        testId: active.getAttribute('data-testid'),
        arrowOpacity: arrow === null ? null : getComputedStyle(arrow).opacity,
        focusVisible: active.matches(':focus-visible'),
        boxShadow: style.boxShadow,
        outlineStyle: style.outlineStyle,
      }
    })
    evidence.focus = { presses, ...focus }
    expect(focus?.testId).toBe('counter-overdue')
    expect(focus?.arrowOpacity, 'arrow on keyboard focus').toBe('1')
    expect(focus?.focusVisible).toBe(true)
    expect(focus?.outlineStyle).toBe('none')
    expect(focus?.boxShadow).toContain('rgb(14, 107, 95)')
    await shot(page, 't28-focus-1440-light.png')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t28-arrow.json'),
      JSON.stringify(evidence, null, 2),
    )
  })

  test('capture inventory', async () => {
    test.setTimeout(60_000)
    const expected = [
      't28-home-1440-light.png',
      't28-home-1440-dark.png',
      't28-strip-1440-light.png',
      't28-strip-1440-dark.png',
      't28-home-1024-light.png',
      't28-strip-1024-light.png',
      't28-home-900-light.png',
      't28-strip-900-light.png',
      't28-hover-1440-light.png',
      't28-focus-1440-light.png',
    ]
    const inventory = expected.map((file) => {
      const size = pngSize(path.join(SHOTS, file))
      return {
        file,
        ...size,
        sha256: createHash('sha256').update(readFileSync(path.join(SHOTS, file))).digest('hex'),
      }
    })
    for (const frame of inventory) {
      expect(frame.width).toBeGreaterThan(0)
      expect(frame.height).toBeGreaterThan(0)
    }
    writeFileSync(
      path.join(EVIDENCE, 'verify-t28-frames.json'),
      JSON.stringify({ frames: inventory }, null, 2),
    )
  })
})
