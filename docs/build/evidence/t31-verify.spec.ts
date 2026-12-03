/**
 * TEMPORARY verification harness for task t31 (MERGE-01 repair + guard).
 * Run once with `--grep @t31` against the fresh preview build, then removed;
 * the PNGs and JSON stay under docs/build/. It measures the seven repaired
 * text sites from the rendered page in both themes and checks no collateral.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { openApp, writeStore } from './support/app'
import { expect, test } from './support/fixtures'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

type Theme = 'light' | 'dark'
const BELLA_ID = 'demo-pet-bella'
const MUTED: Record<Theme, string> = {
  light: 'rgb(107, 102, 96)',
  dark: 'rgb(169, 163, 155)',
}
const INK: Record<Theme, string> = {
  light: 'rgb(27, 26, 24)',
  dark: 'rgb(244, 241, 236)',
}
const STATUS_OVERDUE: Record<Theme, string> = {
  light: 'rgb(179, 38, 30)',
  dark: 'rgb(255, 122, 112)',
}
const CAPTIONS = [
  'Pets in the household',
  'Pets with a past-due dose',
  'Pets due within the 30-day window',
  'Visits booked Mon–Sun',
] as const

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

async function shotElement(page: Page, selector: string, file: string): Promise<void> {
  await page.waitForTimeout(300)
  await page
    .locator(selector)
    .first()
    .screenshot({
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
  await page.waitForTimeout(350)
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
  await page.waitForTimeout(300)
}

interface TextFact {
  text: string
  fontSize: string
  colour: string
  className: string
  height?: number
}

async function textFact(page: Page, selector: string): Promise<TextFact> {
  return page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        text: (element.textContent ?? '').trim(),
        fontSize: style.fontSize,
        colour: style.color,
        className: element.getAttribute('class') ?? '',
        height: Math.round(element.getBoundingClientRect().height),
      }
    })
}

async function sidebarFacts(page: Page, theme: Theme) {
  const status = await textFact(
    page,
    `[data-testid="sidebar-pet-${BELLA_ID}"] > span:last-child > span:last-child`,
  )
  const name = await textFact(page, `[data-testid="sidebar-pet-${BELLA_ID}"] span.truncate`)
  const addPet = await textFact(page, '[data-testid="sidebar-add-pet"] span')
  const row = await page
    .getByTestId(`sidebar-pet-${BELLA_ID}`)
    .evaluate((element) => Math.round(element.getBoundingClientRect().height))
  expect(name.fontSize, 'pet name 14.5px').toBe('14.5px')
  expect(status.fontSize, 'pet status line 12px').toBe('12px')
  expect(Number.parseFloat(name.fontSize), 'name larger than status').toBeGreaterThan(
    Number.parseFloat(status.fontSize),
  )
  expect(status.className).toContain('text-caption')
  expect(status.colour, 'status muted').toBe(MUTED[theme])
  expect(addPet.fontSize, 'Add pet 13px').toBe('13px')
  expect(addPet.className).toContain('text-small')
  expect(row, 'sidebar row stays 52px').toBe(52)
  return { status, name, addPet, rowHeight: row }
}

async function attentionFacts(page: Page, theme: Theme) {
  const detail = await textFact(
    page,
    '[data-testid^="attention-row-"] > span:nth-child(2) > span:nth-child(2)',
  )
  expect(detail.fontSize, 'attention detail 12px').toBe('12px')
  expect(detail.className).toContain('text-caption')
  expect(detail.colour, 'attention status colour').toBe(STATUS_OVERDUE[theme])
  const rail = await page.getByTestId('attention-rail').evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return { width: Math.round(rect.width), height: Math.round(rect.height) }
  })
  return { detail, rail }
}

async function kpiFacts(page: Page) {
  return page.evaluate(
    (captions) => {
      const cells = ['counter-pets', 'counter-overdue', 'counter-due-soon', 'counter-visits'].map(
        (id) => {
          const cell = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
          const value = document.querySelector<HTMLElement>(`[data-testid="${id}-value"]`)
          const caption = cell?.querySelector<HTMLElement>('span.text-caption')
          return {
            id,
            valueSize: value === null ? null : getComputedStyle(value).fontSize,
            caption: (caption?.textContent ?? '').trim(),
            arrows: cell?.querySelectorAll('svg').length ?? 0,
            arrowOpacity:
              cell?.querySelector('svg') === null || cell?.querySelector('svg') === undefined
                ? null
                : getComputedStyle(cell.querySelector('svg') as SVGElement).opacity,
          }
        },
      )
      return {
        cells,
        captionsOkay: cells.map((cell) => cell.caption).join('|') === captions.join('|'),
      }
    },
    [...CAPTIONS],
  )
}

test.describe('@t31 MERGE-01 repair', () => {
  test('light 1440: the seven repaired sites render at their intended sizes', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = {}

    // Home: sidebar + attention + KPI
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    await page.waitForTimeout(400)
    const sidebar = await sidebarFacts(page, 'light')
    const attention = await attentionFacts(page, 'light')
    const kpi = await kpiFacts(page)
    expect(kpi.captionsOkay, 'one caption grammar').toBe(true)
    for (const cell of kpi.cells) {
      expect(cell.valueSize, `${cell.id}: KPI value stays 40px`).toBe('40px')
      expect(cell.arrows, `${cell.id}: hover arrow present`).toBe(1)
      expect(cell.arrowOpacity, `${cell.id}: arrow hidden at rest`).toBe('0')
    }
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(homeOverflow).toBeLessThanOrEqual(1)
    await shotElement(page, '[data-testid="app-sidebar"]', 't31-sidebar-1440-light.png')
    await shotElement(page, '[data-testid="attention-rail"]', 't31-attention-1440-light.png')

    // Records table (pet-scoped)
    await openApp(page, `/pets/${BELLA_ID}/records`)
    await expect(page.getByTestId('records-list')).toBeVisible()
    await page.waitForTimeout(300)
    const recordsDate = await textFact(page, '[data-testid^="record-row-"] td:first-child span')
    const recordsTreatment = await textFact(
      page,
      '[data-testid^="record-row-"] td:nth-child(5) span',
    )
    const recordsDateCell = await page
      .locator('[data-testid^="record-row-"] td:first-child')
      .first()
      .evaluate((element) => getComputedStyle(element).color)
    expect(recordsDate.fontSize, 'records date cell 13px').toBe('13px')
    expect(recordsTreatment.fontSize, 'records treatment cell 13px').toBe('13px')
    expect(recordsDate.className).toContain('text-small')
    expect(recordsTreatment.className).toContain('text-small')
    expect(recordsDateCell, 'records cell muted').toBe(MUTED.light)
    const recordsOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(recordsOverflow).toBeLessThanOrEqual(1)
    await shotElement(page, '[data-testid="records-list"]', 't31-records-1440-light.png')

    // Journal filter chips
    await openApp(page, '/journal')
    await expect(page.locator('button[aria-pressed]').first()).toBeVisible()
    await page.waitForTimeout(300)
    const chip = await textFact(page, 'button[aria-pressed]')
    expect(chip.fontSize, 'journal filter chip 13px').toBe('13px')
    expect(chip.className).toContain('text-small')
    expect(chip.colour, 'active chip ink').toBe(INK.light)
    expect(chip.height).toBe(32)
    const chipCount = await page.locator('button[aria-pressed]').count()
    await shotElement(
      page,
      'aside[aria-label="Journal filters"] section',
      't31-journal-chips-1440-light.png',
    )

    evidence.light = {
      sidebar,
      attention,
      kpi,
      records: { recordsDate, recordsTreatment, recordsDateCell },
      chip: { ...chip, chipCount },
    }
    writeFileSync(path.join(EVIDENCE, 'verify-t31-light.json'), JSON.stringify(evidence, null, 2))
  })

  test('dark 1440: the same seven sites keep their sizes and colours', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await setTheme(page, 'dark')
    const evidence: Record<string, unknown> = {}

    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    await page.waitForTimeout(400)
    const sidebar = await sidebarFacts(page, 'dark')
    const attention = await attentionFacts(page, 'dark')
    const kpi = await kpiFacts(page)
    expect(kpi.captionsOkay, 'one caption grammar (dark)').toBe(true)
    for (const cell of kpi.cells) {
      expect(cell.valueSize).toBe('40px')
      expect(cell.arrows).toBe(1)
    }
    await shotElement(page, '[data-testid="app-sidebar"]', 't31-sidebar-1440-dark.png')
    await shotElement(page, '[data-testid="attention-rail"]', 't31-attention-1440-dark.png')

    await openApp(page, `/pets/${BELLA_ID}/records`)
    await expect(page.getByTestId('records-list')).toBeVisible()
    await page.waitForTimeout(300)
    const recordsDate = await textFact(page, '[data-testid^="record-row-"] td:first-child span')
    const recordsTreatment = await textFact(
      page,
      '[data-testid^="record-row-"] td:nth-child(5) span',
    )
    const recordsDateCell = await page
      .locator('[data-testid^="record-row-"] td:first-child')
      .first()
      .evaluate((element) => getComputedStyle(element).color)
    expect(recordsDate.fontSize).toBe('13px')
    expect(recordsTreatment.fontSize).toBe('13px')
    expect(recordsDateCell, 'records cell muted (dark)').toBe(MUTED.dark)
    await shotElement(page, '[data-testid="records-list"]', 't31-records-1440-dark.png')

    await openApp(page, '/journal')
    await expect(page.locator('button[aria-pressed]').first()).toBeVisible()
    await page.waitForTimeout(300)
    const chip = await textFact(page, 'button[aria-pressed]')
    expect(chip.fontSize).toBe('13px')
    expect(chip.colour, 'active chip ink (dark)').toBe(INK.dark)
    await shotElement(
      page,
      'aside[aria-label="Journal filters"] section',
      't31-journal-chips-1440-dark.png',
    )

    evidence.dark = { sidebar, attention, kpi, recordsDate, recordsTreatment, chip }
    writeFileSync(path.join(EVIDENCE, 'verify-t31-dark.json'), JSON.stringify(evidence, null, 2))
  })

  test('sidebar empty state keeps its caption size', async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/profile')
    await expect(page.getByTestId('app-shell').or(page.getByTestId('first-run'))).toBeVisible()
    const now = new Date().toISOString()
    await writeStore(page, 'owner', [
      {
        id: 'owner',
        name: 'Daniel Ludwig',
        email: '',
        phone: '',
        address: '',
        createdAt: now,
        updatedAt: now,
      },
    ])
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('sidebar-pets-empty')).toBeVisible()
    await page.waitForTimeout(300)
    const empty = await textFact(page, '[data-testid="sidebar-pets-empty"] span')
    expect(empty.fontSize, 'sidebar empty state 12px').toBe('12px')
    expect(empty.className).toContain('text-caption')
    await shotElement(page, '[data-testid="app-sidebar"]', 't31-sidebar-empty-1440-light.png')
    writeFileSync(path.join(EVIDENCE, 'verify-t31-empty.json'), JSON.stringify({ empty }, null, 2))
  })

  test('capture inventory', async () => {
    test.setTimeout(60_000)
    const expected = [
      't31-sidebar-1440-light.png',
      't31-sidebar-1440-dark.png',
      't31-records-1440-light.png',
      't31-records-1440-dark.png',
      't31-journal-chips-1440-light.png',
      't31-journal-chips-1440-dark.png',
      't31-attention-1440-light.png',
      't31-attention-1440-dark.png',
      't31-sidebar-empty-1440-light.png',
    ]
    const inventory = expected.map((file) => {
      const size = pngSize(path.join(SHOTS, file))
      return {
        file,
        ...size,
        sha256: createHash('sha256')
          .update(readFileSync(path.join(SHOTS, file)))
          .digest('hex'),
      }
    })
    for (const frame of inventory) {
      expect(frame.width).toBeGreaterThan(0)
      expect(frame.height).toBeGreaterThan(0)
    }
    writeFileSync(
      path.join(EVIDENCE, 'verify-t31-frames.json'),
      JSON.stringify({ frames: inventory }, null, 2),
    )
  })
})
