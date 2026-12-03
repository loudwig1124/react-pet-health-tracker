/**
 * Mobile Home (plan 13, phase P1): the stacked single column below 768 px.
 *
 * Own file on purpose: `e2e/mobile.spec.ts` belongs to the mobile frame (P0)
 * and was overwritten once when two members appended to it on the same night;
 * the captain split the files one-owner-each (2026-12-03). Everything here is
 * additive — no desktop spec is edited to accommodate the phone, and the
 * desktop composition is measured here to prove it did not move.
 *
 * The layout is measured, not eyeballed: every card box is read from the
 * rendered page at 390×844 and 360×800, in both theme states.
 *
 * The calendar hit area was deferred to the calendar owner on 2026-12-03 and
 * closed by the t31 repair (t27 F3): at phone widths both surfaces now render
 * 44×44 day cells and 44×44 month arrows (the compact desktop row keeps its
 * 24 px cells — the media arm only matches below 768 px). The t29 hit-test
 * repair is unchanged: the arrows still take real pointer input.
 */
import { mkdirSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { expectNoHorizontalOverflow, localDateISO, minutesFromNow, openApp } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const SHOTS_DIR = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS_DIR, { recursive: true })

const PHONE = { width: 390, height: 844 } as const
const SMALL_PHONE = { width: 360, height: 800 } as const

/** The single shared mobile gutter (the shell's --page-gutter below 1024). */
const GUTTER = 16

const BELLA: SeedPet = {
  id: 'e2e-home-bella',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  dateOfBirth: localDateISO(-1300),
  weightKg: 12.4,
}
const MISO: SeedPet = { id: 'e2e-home-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

/** Plan 13 order: strip → Next appointments → Calendar → attention → journal. */
const HOME_ORDER = [
  'dashboard-counters',
  'next-appointments',
  'home-calendar',
  'attention-rail',
  'recent-journal',
] as const

/** The six seeded visits, as day offsets from today (the calendar's dots). */
const VISIT_DAY_OFFSETS = [1, 2, 3, 4, 5, 6] as const

/** Six journal rows: one per hour, newest first, all in the past. */
const JOURNAL_OFFSET_MINUTES = [-5, -65, -125, -185, -245, -305] as const

/** The KPI captions stay the shipped grammar; mobile must not clip them. */
const KPI_CAPTIONS = [
  'Pets in the household',
  'Pets with a past-due dose',
  'Pets due within the 30-day window',
  'Visits booked Mon–Sun',
] as const

async function seedHome(page: Page): Promise<void> {
  await seedHousehold(page, {
    pets: [BELLA, MISO],
    vaccinations: [
      {
        id: 'e2e-home-dose-overdue',
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
      {
        id: 'e2e-home-dose-soon',
        petId: MISO.id,
        vaccineName: 'FeLV',
        vaccinationDate: localDateISO(-355),
        nextDueDate: localDateISO(10),
      },
    ],
    appointments: VISIT_DAY_OFFSETS.map((offset, index) => ({
      id: `e2e-home-visit-${index}`,
      petId: index % 2 === 0 ? BELLA.id : MISO.id,
      scheduledAt: minutesFromNow(offset * 24 * 60).toISOString(),
      clinicName: 'Paws & Claws Veterinary Clinic',
      purpose: `Home visit ${index + 1}`,
    })),
    journal: JOURNAL_OFFSET_MINUTES.map((offset, index) => ({
      id: `e2e-home-journal-${index}`,
      petId: index % 2 === 0 ? BELLA.id : MISO.id,
      kind: 'walk' as const,
      occurredAt: minutesFromNow(offset).toISOString(),
      note: `Home journal ${index + 1}`,
    })),
  })
}

async function openMobile(
  page: Page,
  route = '/',
  size: { width: number; height: number } = PHONE,
): Promise<void> {
  await page.setViewportSize({ width: size.width, height: size.height })
  await openApp(page, route)
}

/** Wait for the lazy Home islands: overview data, calendar and quick log. */
async function waitForHome(page: Page): Promise<void> {
  await expect(page.getByTestId('dashboard-overview')).toBeVisible()
  await expect(page.getByTestId('dashboard-counters')).toBeVisible()
  await expect(page.getByTestId('home-calendar').getByTestId('appointments-calendar')).toBeVisible()
  await expect(page.getByTestId('recent-journal')).toBeVisible()
  await expect(page.getByTestId('quick-log')).toBeVisible()
}

interface Column {
  left: number
  right: number
  width: number
}

/**
 * The content column's inner box. The shell reserves a stable scrollbar gutter,
 * so absolute viewport arithmetic would be off by the gutter width; measuring
 * the pane counts what the route actually gets.
 */
async function contentColumn(page: Page): Promise<Column> {
  return page.evaluate(() => {
    const content = document.querySelector<HTMLElement>('[data-testid="app-content"]')
    if (content === null) {
      throw new Error('app-content is missing')
    }
    const rect = content.getBoundingClientRect()
    const style = getComputedStyle(content)
    const paddingLeft = parseFloat(style.paddingLeft)
    const paddingRight = parseFloat(style.paddingRight)
    return {
      left: rect.left + paddingLeft,
      right: rect.right - paddingRight,
      width: content.clientWidth - paddingLeft - paddingRight,
    }
  })
}

/** The first day of the month `offset` months from today, as the calendar keys it. */
function monthKeyOffset(offset: number): string {
  const today = new Date()
  const month = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-01`
}

test.describe('mobile Home column', () => {
  test('is one column in the plan order at 390 and 360', async ({ page }) => {
    await seedHome(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      const label = `${size.width}×${size.height}`
      await openMobile(page, '/', size)
      await waitForHome(page)

      // On a phone nothing is hidden by the desktop `min-[1200px]` rules.
      for (const id of HOME_ORDER) {
        await expect(page.getByTestId(id), `${label}: ${id} is visible`).toBeVisible()
      }

      const column = await contentColumn(page)
      const facts = await page.evaluate((ids) => {
        const read = (id: string) => {
          const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
          if (element === null) {
            return null
          }
          const rect = element.getBoundingClientRect()
          return {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
            width: rect.width,
            height: rect.height,
          }
        }
        return {
          viewport: window.innerWidth,
          boxes: Object.fromEntries(ids.map((id) => [id, read(id)])),
        }
      }, HOME_ORDER)

      let previous: { top: number; bottom: number } | null = null
      for (const id of HOME_ORDER) {
        const box = facts.boxes[id]
        if (box === null || box === undefined) {
          throw new Error(`${label}: ${id} has no box`)
        }
        // One column: every card is flush with the 16 px gutter and full width.
        expect(box.left, `${label}: ${id} left edge`).toBeCloseTo(GUTTER, 1)
        expect(box.width, `${label}: ${id} column width`).toBeCloseTo(column.width, 0)
        // Reading order: each card starts below the previous card's bottom edge.
        if (previous !== null) {
          expect(box.top, `${label}: ${id} starts below the previous card`).toBeGreaterThanOrEqual(
            previous.bottom - 0.5,
          )
          expect(box.top, `${label}: ${id} is not beside the previous card`).toBeGreaterThan(
            previous.top,
          )
        }
        previous = { top: box.top, bottom: box.bottom }
      }

      // Every Next-appointments row still names its pet at 360 (the date takes
      // its own line inside the card, so the pet never collapses to an ellipsis).
      const petCells = await page.evaluate(() => {
        const rows = [
          ...document.querySelectorAll<HTMLElement>('[data-testid^="next-appointment-"]'),
        ]
        return rows.map((row) => {
          const pet = row.querySelectorAll<HTMLElement>(':scope > span')[1]
          if (pet === undefined) {
            return null
          }
          return {
            text: pet.textContent?.trim() ?? '',
            clipped: pet.scrollWidth - pet.clientWidth,
          }
        })
      })
      expect(petCells.length, `${label}: four next-appointment rows`).toBe(4)
      for (const pet of petCells) {
        expect(pet, `${label}: a pet cell per row`).not.toBeNull()
        expect(pet?.text ?? '', `${label}: the pet is named`).toMatch(/^(Bella|Miso)$/u)
        expect(
          pet?.clipped ?? 1,
          `${label}: ${pet?.text ?? '?'} is not clipped`,
        ).toBeLessThanOrEqual(1)
      }

      await expectNoHorizontalOverflow(page, `Home @${label}`)
    }
  })

  test('keeps the KPI strip 2×2 and readable at 390 and 360', async ({ page }) => {
    await seedHome(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      const label = `${size.width}×${size.height}`
      await openMobile(page, '/', size)
      await waitForHome(page)

      const column = await contentColumn(page)
      const strip = await page.evaluate(() => {
        const root = document.querySelector<HTMLElement>('[data-testid="dashboard-counters"]')
        if (root === null) {
          return null
        }
        const box = (element: Element) => {
          const rect = element.getBoundingClientRect()
          return {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
            width: rect.width,
            height: rect.height,
          }
        }
        const cells = [...root.querySelectorAll<HTMLAnchorElement>('a[data-testid^="counter-"]')]
        return {
          viewport: window.innerWidth,
          strip: box(root),
          cells: cells.map((cell) => {
            const caption = cell.querySelector<HTMLElement>('[data-testid$="-detail"]')
            const cellLabel = cell.querySelector<HTMLElement>('[data-testid$="-label"]')
            const value = cell.querySelector<HTMLElement>('[data-testid$="-value"]')
            const valueStyle = value === null ? null : getComputedStyle(value)
            return {
              box: box(cell),
              caption:
                caption === null
                  ? null
                  : {
                      text: caption.textContent ?? '',
                      scrollWidth: caption.scrollWidth,
                      clientWidth: caption.clientWidth,
                      scrollHeight: caption.scrollHeight,
                      clientHeight: caption.clientHeight,
                    },
              label:
                cellLabel === null
                  ? null
                  : { scrollWidth: cellLabel.scrollWidth, clientWidth: cellLabel.clientWidth },
              number:
                valueStyle === null
                  ? null
                  : { fontSize: valueStyle.fontSize, fontWeight: valueStyle.fontWeight },
            }
          }),
        }
      })

      if (strip === null) {
        throw new Error(`${label}: the KPI strip is missing`)
      }
      expect(strip.cells.length, `${label}: four counters`).toBe(4)
      // The strip itself is flush with the same gutter as the cards.
      expect(strip.strip.left, `${label}: strip left`).toBeCloseTo(GUTTER, 1)
      expect(strip.strip.width, `${label}: strip width`).toBeCloseTo(column.width, 0)

      const [pets, overdue, dueSoon, visits] = strip.cells
      if (!pets || !overdue || !dueSoon || !visits) {
        throw new Error(`${label}: the KPI strip does not render four cells`)
      }
      // The strip's 1 px hairline border sits on each side of the 2×2 grid.
      const half = (strip.strip.width - 2) / 2

      // 2×2: two cells per row, equal widths, the second row below the first.
      expect(pets.box.top, `${label}: row 1`).toBeCloseTo(overdue.box.top, 0)
      expect(dueSoon.box.top, `${label}: row 2`).toBeCloseTo(visits.box.top, 0)
      expect(dueSoon.box.top, `${label}: row 2 sits under row 1`).toBeGreaterThanOrEqual(
        pets.box.bottom - 0.5,
      )
      for (const cell of strip.cells) {
        expect(cell.box.width, `${label}: half-width cell`).toBeCloseTo(half, 0)
        expect(cell.box.height, `${label}: a readable cell`).toBeGreaterThanOrEqual(86)
        // The number is the hero: 40 px / 700 at every phone width.
        expect(cell.number, `${label}: counter number`).not.toBeNull()
        expect(cell.number?.fontSize, `${label}: number size`).toBe('40px')
        expect(cell.number?.fontWeight, `${label}: number weight`).toBe('700')
      }
      for (const [index, cell] of strip.cells.entries()) {
        if (cell.caption === null || cell.label === null) {
          throw new Error(`${label}: counter ${index} is missing its caption/label`)
        }
        expect(cell.caption.text.trim(), `${label}: caption ${index}`).toBe(
          KPI_CAPTIONS[index] ?? '',
        )
        // No ellipsis and no clipped line: the full caption is laid out.
        expect(cell.caption.scrollWidth, `${label}: caption ${index} width`).toBeLessThanOrEqual(
          cell.caption.clientWidth + 1,
        )
        expect(cell.caption.scrollHeight, `${label}: caption ${index} height`).toBeLessThanOrEqual(
          cell.caption.clientHeight + 1,
        )
        expect(cell.label.scrollWidth, `${label}: label ${index} width`).toBeLessThanOrEqual(
          cell.label.clientWidth + 1,
        )
      }

      await expectNoHorizontalOverflow(page, `KPI strip @${label}`)
    }
  })

  test('keeps the compact calendar, its marked days and the day deep link', async ({ page }) => {
    await seedHome(page)

    const monthPrefix = localDateISO(0).slice(0, 7)
    const expectedMonth = `${monthPrefix}-01`
    const expectedDays = [
      ...new Set(VISIT_DAY_OFFSETS.map((offset) => localDateISO(offset))),
    ].filter((day) => day.startsWith(monthPrefix))

    for (const size of [PHONE, SMALL_PHONE]) {
      const label = `${size.width}×${size.height}`
      await openMobile(page, '/', size)
      await waitForHome(page)

      const calendar = page.getByTestId('home-calendar').getByTestId('appointments-calendar')
      await expect(calendar, `${label}: calendar`).toHaveAttribute('data-month', expectedMonth)

      // t31 (t27 F3): the phone day target is 44×44, not the compact 24 px cell
      // the 280 px desktop row uses. The desktop pin lives in the desktop test.
      const dayCell = await page
        .locator('[data-testid="home-calendar"] td button')
        .first()
        .evaluate((element) => {
          const rect = element.getBoundingClientRect()
          return { width: rect.width, height: rect.height }
        })
      expect(dayCell.width, `${label}: day cell width`).toBeCloseTo(44, 0)
      expect(dayCell.height, `${label}: day cell height`).toBeCloseTo(44, 0)

      // The dots and the header chip agree with the fixture's visit days.
      await expect(
        page.locator('[data-testid="home-calendar"] [class*="after:bg-primary"]'),
        `${label}: marked days`,
      ).toHaveCount(expectedDays.length)
      await expect(page.getByTestId('dashboard-calendar-count')).toHaveText(
        String(expectedDays.length),
      )

      await expectNoHorizontalOverflow(page, `Home calendar @${label}`)
    }

    // Month navigation still takes a real pointer click (the t29 hit-test repair).
    await openMobile(page, '/', PHONE)
    await waitForHome(page)
    const card = page.getByTestId('home-calendar')
    const calendar = card.getByTestId('appointments-calendar')
    await card.getByRole('button', { name: 'Go to the Next Month' }).click()
    await expect(calendar).toHaveAttribute('data-month', monthKeyOffset(1))
    await card.getByRole('button', { name: 'Go to the Previous Month' }).click()
    await expect(calendar).toHaveAttribute('data-month', expectedMonth)

    // A marked day deep-links into the Appointments page's own `?day=` state.
    const marked = page.locator('[data-testid="home-calendar"] [class*="after:bg-primary"]').first()
    const dayNumber = (await marked.textContent())?.trim() ?? ''
    expect(dayNumber, 'a marked day is on screen').not.toBe('')
    const dayKey = `${monthPrefix}-${String(Number(dayNumber)).padStart(2, '0')}`
    await marked.locator('button').click()
    await expect(page).toHaveURL(new RegExp(`/appointments\\?day=${dayKey}$`))
    await expect(page.getByTestId('page-title')).toHaveText('Appointments')
    await expect(page.getByTestId('appointments-day-chip')).toContainText(dayNumber)
  })

  test('keeps Quick log usable at phone width', async ({ page }) => {
    await seedHome(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      const label = `${size.width}×${size.height}`
      await openMobile(page, '/', size)
      await waitForHome(page)

      const column = await contentColumn(page)
      const facts = await page.evaluate(() => {
        const bar = document.querySelector<HTMLElement>('[data-testid="quick-log"]')
        if (bar === null) {
          return null
        }
        const box = (element: Element) => {
          const rect = element.getBoundingClientRect()
          return {
            left: rect.left,
            right: rect.right,
            width: rect.width,
            height: rect.height,
          }
        }
        return {
          viewport: window.innerWidth,
          bar: box(bar),
          controls: [...bar.querySelectorAll<HTMLElement>('button, select, a')].map((element) => ({
            id:
              element.getAttribute('data-testid') ??
              element.getAttribute('aria-label') ??
              element.tagName.toLowerCase(),
            ...box(element),
          })),
        }
      })

      if (facts === null) {
        throw new Error(`${label}: Quick log is missing`)
      }
      // The bar is inside the 16 px gutter and nothing inside it spills out.
      expect(facts.bar.left, `${label}: Quick log left`).toBeGreaterThanOrEqual(GUTTER - 1)
      expect(facts.bar.right, `${label}: Quick log right`).toBeLessThanOrEqual(column.right + 1)
      expect(facts.controls.length, `${label}: quick-log controls`).toBe(6) // select + 4 kinds + More…
      for (const control of facts.controls) {
        expect(control.left, `${label}: ${control.id} left`).toBeGreaterThanOrEqual(GUTTER - 1)
        expect(control.right, `${label}: ${control.id} right`).toBeLessThanOrEqual(column.right + 1)
        expect(control.width, `${label}: ${control.id} width`).toBeGreaterThanOrEqual(24)
        expect(control.height, `${label}: ${control.id} height`).toBeGreaterThanOrEqual(28)
      }

      // It works, not just renders: one click logs a walk and offers Undo.
      if (size.width === PHONE.width) {
        await page.getByTestId('quick-log-walk').click()
        await expect(page.getByTestId('journal-undo')).toBeVisible()
      }

      await expectNoHorizontalOverflow(page, `Quick log @${label}`)
    }
  })

  test('compacts the section page head at phone width and leaves the desktop head identical', async ({
    page,
  }) => {
    await seedHome(page)
    await openMobile(page, '/vaccinations', PHONE)
    await expect(page.getByTestId('page-title')).toHaveText('Vaccinations')

    const read = () =>
      page.evaluate(() => {
        const readOne = (testId: string) => {
          const element = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
          if (element === null) {
            return null
          }
          const rect = element.getBoundingClientRect()
          const style = getComputedStyle(element)
          return {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
            height: rect.height,
            fontSize: style.fontSize,
            lineHeight: style.lineHeight,
          }
        }
        return {
          head: readOne('page-head'),
          title: readOne('page-title'),
          meta: readOne('page-meta'),
          action: readOne('vaccination-add'),
        }
      })

    const column = await contentColumn(page)
    const mobile = await read()
    expect(mobile.head?.left, 'head starts on the 16 px gutter').toBeCloseTo(GUTTER, 1)
    expect(mobile.title?.fontSize, 'compact h1 size').toBe('17px')
    expect(mobile.title?.lineHeight, 'compact h1 line box').toBe('24px')
    // Title + meta stack: the meta line starts below the title's bottom edge.
    expect(mobile.meta?.top ?? 0, 'meta under the title').toBeGreaterThanOrEqual(
      (mobile.title?.bottom ?? 0) - 1,
    )
    // The primary action is a real touch control and stays inside the viewport.
    expect(mobile.action?.height, 'mobile action height').toBeGreaterThanOrEqual(44)
    expect(mobile.action?.left ?? 0, 'action left').toBeGreaterThanOrEqual(GUTTER - 1)
    expect(mobile.action?.right ?? 0, 'action right').toBeLessThanOrEqual(column.right + 1)

    // Desktop floor: the same head keeps the shipped 24/30 title and 32 px button.
    await page.setViewportSize({ width: 1024, height: 768 })
    await expect(page.getByTestId('app-sidebar')).toBeVisible()
    await expect(page.getByTestId('page-head')).toBeVisible()

    const desktop = await read()
    expect(desktop.title?.fontSize, 'desktop h1 size is unchanged').toBe('24px')
    expect(desktop.title?.lineHeight, 'desktop h1 line box is unchanged').toBe('30px')
    // Sub-pixel layout can report 32.0000076 for the 32 px button; keep the
    // shipped desktop value but compare within a tenth of a pixel.
    expect(desktop.action?.height, 'desktop action height is unchanged').toBeCloseTo(32, 1)
    expect(desktop.meta?.top ?? 0, 'desktop meta under the title').toBeGreaterThanOrEqual(
      (desktop.title?.bottom ?? 0) - 1,
    )
  })

  test('keeps the desktop Home composition at 1024 and 1440', async ({ page }) => {
    await seedHome(page)
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-overview')).toBeVisible()

    // 1024: the two decision cards only — the phone arm must not leak up here.
    await page.setViewportSize({ width: 1024, height: 768 })
    await expect(page.getByTestId('app-sidebar')).toBeVisible()
    await expect(page.getByTestId('next-appointments')).toBeVisible()
    await expect(page.getByTestId('attention-rail')).toBeVisible()
    await expect(page.getByTestId('home-calendar')).toBeHidden()
    await expect(page.getByTestId('recent-journal')).toBeHidden()

    // 1440: both content rows, the 280 px pinned row and the six-row journal cap.
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(page.getByTestId('home-calendar')).toBeVisible()
    await expect(page.getByTestId('recent-journal')).toBeVisible()
    const row = await page.evaluate(() => {
      const height = (testId: string) =>
        document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)?.getBoundingClientRect()
          .height ?? 0
      const journalRows = [
        ...document.querySelectorAll<HTMLElement>('[data-testid^="recent-journal-row-"]'),
      ]
      return {
        appointments: height('next-appointments'),
        calendar: height('home-calendar'),
        visibleJournalRows: journalRows.filter(
          (element) => getComputedStyle(element).display !== 'none',
        ).length,
      }
    })
    expect(row.appointments, 'desktop row height').toBeCloseTo(280, 0)
    expect(row.calendar, 'desktop row height').toBeCloseTo(280, 0)
    expect(row.visibleJournalRows, '1440 journal cap').toBe(6)
    await expectNoHorizontalOverflow(page, 'desktop Home at 1440')
  })
})

test.describe('mobile Home @shots', () => {
  test('captures Home at 390 light/dark and 360 light/dark', async ({ page }) => {
    await seedHome(page)
    const shot = async (name: string): Promise<void> => {
      await page.waitForTimeout(250)
      await page.screenshot({ path: path.join(SHOTS_DIR, name), animations: 'disabled' })
    }

    // 390 light.
    await openMobile(page, '/', PHONE)
    await waitForHome(page)
    await expectNoHorizontalOverflow(page, 'Home 390 light')
    await shot('t25-home-390-light.png')

    // 390 dark.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'dark')
    })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await waitForHome(page)
    await expect(page.locator('html')).toHaveClass(/dark/u)
    await expectNoHorizontalOverflow(page, 'Home 390 dark')
    await shot('t25-home-390-dark.png')

    // 360 light.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'light')
    })
    await page.emulateMedia({ colorScheme: 'light' })
    await page.setViewportSize(SMALL_PHONE)
    await page.reload()
    await waitForHome(page)
    await expect(page.locator('html')).not.toHaveClass(/dark/u)
    await expectNoHorizontalOverflow(page, 'Home 360 light')
    await shot('t25-home-360-light.png')

    // 360 dark.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'dark')
    })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await waitForHome(page)
    await expect(page.locator('html')).toHaveClass(/dark/u)
    await expectNoHorizontalOverflow(page, 'Home 360 dark')
    await shot('t25-home-360-dark.png')

    // One tall frame of the whole stacked column at the narrow width.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'light')
    })
    await page.emulateMedia({ colorScheme: 'light' })
    await page.setViewportSize({ width: 390, height: 1800 })
    await page.reload()
    await waitForHome(page)
    await shot('t25-home-390-light-stack.png')
  })
})
