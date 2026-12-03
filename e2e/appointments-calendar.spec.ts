/**
 * t15 — Appointments calendar view: the table card aligns with the calendar
 * card, because the visible "All visits in this segment" heading above the
 * table is gone. The selected day survives in the toolbar's day chip (and the
 * calendar footer), and the table keeps its accessible name.
 *
 * Fixture: the first-run demo household (6 pets, 24 visits, 6 upcoming), the
 * same state the before/after frames were captured in.
 */
import path from 'node:path'

import type { Page } from '@playwright/test'

import { localDateISO, openApp } from './support/app'
import { expect, test } from './support/fixtures'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')

/** The demo household, with its "Sample household loaded" toast expired. */
async function seedDemo(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByTestId('first-run')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('first-run-sample').click()
  await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('[data-testid^="toast-"]')).toHaveCount(0, { timeout: 10_000 })
}

/** "05 Dec 2026" — the chip's date format (`formatDateKey`). */
function chipDate(dayKey: string): string {
  const parts = dayKey.split('-').map(Number)
  const year = parts[0] ?? 0
  const month = parts[1] ?? 1
  const day = parts[2] ?? 1
  const monthName = new Date(year, month - 1, day).toLocaleString('en-GB', {
    month: 'short',
  })
  return `${String(day).padStart(2, '0')} ${monthName} ${year}`
}

async function measureCalendarLayout(page: Page) {
  return page.evaluate(() => {
    const query = (selector: string): HTMLElement | null =>
      document.querySelector<HTMLElement>(selector)
    const box = (
      element: HTMLElement | null,
    ): { top: number; bottom: number; left: number; right: number; height: number } | null => {
      if (element === null) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return {
        top: Math.round(rect.top * 10) / 10,
        bottom: Math.round(rect.bottom * 10) / 10,
        left: Math.round(rect.left * 10) / 10,
        right: Math.round(rect.right * 10) / 10,
        height: Math.round(rect.height * 10) / 10,
      }
    }
    const calendar = query('[data-testid="appointments-calendar"]')
    const table = query('[data-testid="appointments-table"]')
    const tableCard = table?.closest<HTMLElement>('div.rounded-xl') ?? table
    return {
      calendar: box(calendar),
      tableCard: box(tableCard),
      topDelta:
        calendar === null || tableCard === null
          ? null
          : Math.round(
              (tableCard.getBoundingClientRect().top - calendar.getBoundingClientRect().top) * 10,
            ) / 10,
      stackedGap:
        calendar === null || tableCard === null
          ? null
          : Math.round(
              (tableCard.getBoundingClientRect().top - calendar.getBoundingClientRect().bottom) *
                10,
            ) / 10,
      headingPresent: (document.body.textContent ?? '').includes('All visits in this segment'),
      tableAriaLabel: table?.getAttribute('aria-label') ?? null,
      manageButtons: document.querySelectorAll('[data-testid^="appointment-actions-"]').length,
      tabs: box(query('[data-testid="appointments-status-upcoming"]')),
      pageMeta: query('[data-testid="page-meta"]')?.textContent?.trim() ?? null,
      dayChip: box(query('[data-testid="appointments-day-chip"]')),
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
}

test('calendar view: no segment heading, table card on the calendar card top edge', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await seedDemo(page)
  await openApp(page, '/appointments?view=calendar')
  await expect(page.getByTestId('appointments-calendar')).toBeVisible()
  await page.waitForTimeout(300)

  const wide = await measureCalendarLayout(page)
  expect(wide.headingPresent, 'the old segment heading is gone').toBe(false)
  expect(wide.calendar, 'calendar card rendered').not.toBeNull()
  expect(wide.tableCard, 'table card rendered').not.toBeNull()
  expect(
    Math.abs(wide.topDelta ?? 99),
    '1440: table card top = calendar card top',
  ).toBeLessThanOrEqual(1)

  // Accessibility: the visible heading was not the table's label — the table
  // keeps its explicit aria-label, and the role query resolves the same name.
  expect(wide.tableAriaLabel).toBe('Vet appointments')
  await expect(page.getByRole('table', { name: 'Vet appointments' })).toHaveCount(1)

  // Nothing else moved: tabs, Manage column, page head/copy, no overflow.
  expect(wide.tabs?.top, 'tabs row unchanged').toBeCloseTo(180, 0)
  expect(wide.manageButtons, 'Manage column still rendered').toBeGreaterThan(0)
  expect(wide.pageMeta).toContain('24 visits · 6 upcoming')
  expect(wide.documentOverflow).toBeLessThanOrEqual(1)
  await page.screenshot({
    path: path.join(SHOTS, 't15-appointments-calendar-after-1440.png'),
    animations: 'disabled',
  })

  // 1024: below xl the calendar and table stack, so equal *tops* are
  // impossible by construction; the heading block is gone, so the table sits on
  // the 16 px grid gap and the layout stays overflow-free.
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.getByTestId('appointments-calendar')).toBeVisible()
  await page.waitForTimeout(300)
  const narrow = await measureCalendarLayout(page)
  expect(narrow.headingPresent).toBe(false)
  expect(narrow.calendar?.left, '1024 gutter').toBe(272)
  expect(narrow.stackedGap, '1024: table follows the calendar on the 16 px grid gap').toBeCloseTo(
    16,
    0,
  )
  expect(narrow.documentOverflow).toBeLessThanOrEqual(1)
  await page.screenshot({
    path: path.join(SHOTS, 't15-appointments-calendar-after-1024.png'),
    animations: 'disabled',
  })
})

test('calendar view: a selected visit day lives in the toolbar chip and clearing returns to aligned', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await seedDemo(page)
  await openApp(page, '/appointments?view=calendar')
  await expect(page.getByTestId('appointments-calendar')).toBeVisible()

  // Select the demo household's first upcoming visit day (+2 days) from the
  // calendar; its table then has a real row. Near a month boundary the target
  // lives in the next month, so advance the calendar first.
  const target = localDateISO(2)
  if (target.slice(0, 7) !== localDateISO(0).slice(0, 7)) {
    await page.getByRole('button', { name: 'Go to the Next Month' }).click()
  }
  const targetDay = Number(target.slice(8, 10))
  await page
    .locator('[data-testid="appointments-calendar"] button')
    .filter({ hasText: new RegExp(`^${targetDay}$`, 'u') })
    .first()
    .click()
  await expect(page).toHaveURL(new RegExp(`day=${target}`))

  const chip = page.getByTestId('appointments-day-chip')
  await expect(chip, 'day context survives in the toolbar chip').toBeVisible()
  await expect(chip).toContainText(chipDate(target))
  await expect(page.locator('[data-testid^="appointment-row-"]')).toHaveCount(1)
  // The calendar's footer names the selected day as the second context.
  await expect(page.getByTestId('appointments-calendar')).toContainText('Showing')

  const filtered = await measureCalendarLayout(page)
  expect(filtered.headingPresent).toBe(false)
  expect(
    Math.abs(filtered.topDelta ?? 99),
    'day-filtered: table card still aligned with the calendar card',
  ).toBeLessThanOrEqual(1)
  expect(filtered.tableAriaLabel).toBe('Vet appointments')
  await page.screenshot({
    path: path.join(SHOTS, 't15-appointments-day-filter-1440.png'),
    animations: 'disabled',
  })

  // Clearing the chip returns to the default aligned state.
  await chip.click()
  await expect(page.getByTestId('appointments-day-chip')).toHaveCount(0)
  await expect(page).not.toHaveURL(/day=/)
  const cleared = await measureCalendarLayout(page)
  expect(Math.abs(cleared.topDelta ?? 99)).toBeLessThanOrEqual(1)
})
