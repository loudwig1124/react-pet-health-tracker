/**
 * P2 mobile lists and sheets (`docs/plan/13-mobile-layout.md`).
 *
 * Below 768 px the three section tables render as card lists driven by the same
 * view models, and the action dialogs those cards open render as bottom sheets.
 * This spec owns the P2 assertions; `e2e/mobile.spec.ts` owns the P0 frame and
 * `e2e/mobile-home.spec.ts` the P1 Home stack. Desktop behaviour is only
 * guarded here (`≥1024` must stay the committed tables), never changed.
 *
 * The two phone sizes are the plan's audit sizes: 390×844 and 360×800.
 */
import { mkdirSync } from 'node:fs'
import path from 'node:path'

import type { Locator, Page } from '@playwright/test'

import {
  expectNoHorizontalOverflow,
  localDateISO,
  minutesFromNow,
  openApp,
  writeStore,
} from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const PHONE = { width: 390, height: 844 } as const
const SMALL_PHONE = { width: 360, height: 800 } as const
const DESKTOP = { width: 1440, height: 900 } as const
const DESKTOP_FLOOR = { width: 1024, height: 768 } as const

const SHOTS_DIR = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS_DIR, { recursive: true })

const BELLA: SeedPet = {
  id: 'e2e-cards-bella',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  dateOfBirth: localDateISO(-1300),
  weightKg: 12.4,
}
const MISO: SeedPet = {
  id: 'e2e-cards-miso',
  name: 'Miso',
  species: 'Cat',
  breed: 'Domestic shorthair',
  weightKg: 4.2,
}

const RABIES_ID = 'e2e-cards-dose-rabies'
const DHPP_ID = 'e2e-cards-dose-dhpp'
const FELV_ID = 'e2e-cards-dose-felv'
const UPCOMING_ID = 'e2e-cards-visit-bella'
const CLOSED_ID = 'e2e-cards-visit-past'
const OTITIS_ID = 'e2e-cards-record-otitis'
const DENTAL_ID = 'e2e-cards-record-dental'

/**
 * Two pets, three doses (overdue / due soon / up to date), two upcoming visits,
 * one completed visit, and two clinical notes. Records are written raw because
 * the fixture's record writer leaves vet/treatment/medication null and the card
 * must prove those fields render when they exist. After the fixture the live
 * queries start from the fixture rows.
 */
async function seedCardsHousehold(page: Page): Promise<void> {
  await seedHousehold(page, {
    pets: [BELLA, MISO],
    vaccinations: [
      {
        id: RABIES_ID,
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccineTypeId: 'vaccine-rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
      {
        id: DHPP_ID,
        petId: BELLA.id,
        vaccineName: 'DHPP',
        vaccineTypeId: 'vaccine-dhpp',
        vaccinationDate: localDateISO(-370),
        nextDueDate: localDateISO(8),
      },
      {
        id: FELV_ID,
        petId: MISO.id,
        vaccineName: 'FeLV',
        vaccineTypeId: 'vaccine-felv',
        vaccinationDate: localDateISO(-355),
        nextDueDate: localDateISO(200),
      },
    ],
    appointments: [
      {
        id: UPCOMING_ID,
        petId: BELLA.id,
        scheduledAt: minutesFromNow(3 * 24 * 60).toISOString(),
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: 'Annual wellness check',
      },
      {
        id: 'e2e-cards-visit-miso',
        petId: MISO.id,
        scheduledAt: minutesFromNow(9 * 24 * 60).toISOString(),
        clinicName: 'Riverbend Animal Hospital',
        purpose: 'Dental cleaning',
      },
      {
        id: CLOSED_ID,
        petId: BELLA.id,
        scheduledAt: minutesFromNow(-20 * 24 * 60).toISOString(),
        status: 'completed',
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: 'Ear check',
      },
    ],
  })

  const now = new Date().toISOString()
  await writeStore(page, 'health_record', [
    {
      id: OTITIS_ID,
      petId: BELLA.id,
      recordedOn: localDateISO(-20),
      condition: 'Bacterial otitis',
      diagnosis: 'Otitis externa',
      treatment: 'Ear flush and recheck in 10 days',
      prescribedMedication: 'Otomax',
      vetName: 'Dr. Lin',
      createdAt: now,
    },
    {
      id: DENTAL_ID,
      petId: MISO.id,
      recordedOn: localDateISO(-60),
      condition: 'Dental tartar',
      diagnosis: 'Grade 2 tartar',
      treatment: 'Scale and polish',
      prescribedMedication: null,
      vetName: 'Dr. Reyes',
      createdAt: now,
    },
  ])
  await page.reload()
  await expect(page.getByTestId('app-shell')).toBeVisible()
}

async function openMobile(
  page: Page,
  route: string,
  size: { width: number; height: number } = PHONE,
): Promise<void> {
  await page.setViewportSize(size)
  await openApp(page, route)
}

/** All rendered cards of one list, whatever the data. */
function cards(page: Page, kind: 'vaccination' | 'appointment' | 'record'): Locator {
  return page.locator(`[data-testid^="${kind}-card-"]`)
}

interface SheetBox {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
  viewportWidth: number
  viewportHeight: number
}

async function sheetBox(sheet: Locator): Promise<SheetBox> {
  return sheet.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    }
  })
}

/**
 * Wait for the entry animation to finish before measuring geometry. The sheet
 * slides in for 200 ms; a loaded gate can still be mid-animation when
 * `toBeVisible()` resolves, which is a measurement race, not a layout bug.
 */
async function settleSheet(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }),
  )
  await page.evaluate(async () => {
    await Promise.all(
      document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    )
  })
}

/** Every control inside a sheet, measured; plan 13 requires ≥44×44 touch boxes. */
async function sheetControls(
  sheet: Locator,
): Promise<{ label: string; width: number; height: number }[]> {
  return sheet.evaluate((element) =>
    [...element.querySelectorAll<HTMLElement>('button, input, select, textarea')]
      .filter((control) => control.getAttribute('type') !== 'hidden')
      .map((control) => {
        const rect = control.getBoundingClientRect()
        return {
          label:
            control.getAttribute('data-testid') ??
            control.getAttribute('aria-label') ??
            control.textContent?.trim().slice(0, 30) ??
            control.tagName,
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        }
      }),
  )
}

async function expectSheetTouchTargets(sheet: Locator, context: string): Promise<void> {
  const controls = await sheetControls(sheet)
  expect(controls.length, `${context}: controls found`).toBeGreaterThan(0)
  for (const control of controls) {
    expect(control.height, `${context}: "${control.label}" height`).toBeGreaterThanOrEqual(44)
    expect(control.width, `${context}: "${control.label}" width`).toBeGreaterThanOrEqual(44)
  }
}

async function expectBottomSheet(sheet: Locator, context: string): Promise<SheetBox> {
  await expect(sheet).toHaveAttribute('data-sheet', 'bottom')
  const box = await sheetBox(sheet)
  expect(box.left, `${context}: left edge`).toBeCloseTo(0, 0)
  expect(box.right, `${context}: right edge`).toBeCloseTo(box.viewportWidth, 0)
  expect(box.width, `${context}: full width`).toBeGreaterThanOrEqual(box.viewportWidth - 1)
  expect(box.bottom, `${context}: bottom edge`).toBeCloseTo(box.viewportHeight, 0)
  expect(box.top, `${context}: top edge`).toBeGreaterThanOrEqual(0)
  return box
}

/* ------------------------------------------------------------------- cards */

test.describe('phone card lists', () => {
  test('each list renders cards, not a table, at 390 and 360 with no sideways scroll', async ({
    page,
  }) => {
    await seedCardsHousehold(page)

    const lists = [
      { route: '/vaccinations', root: 'vaccinations-cards', expected: 3 },
      { route: '/appointments', root: 'appointments-cards', expected: 2 },
      { route: '/records', root: 'records-cards', expected: 2 },
    ] as const

    for (const size of [PHONE, SMALL_PHONE]) {
      for (const list of lists) {
        await openMobile(page, list.route, size)
        await expect(page.getByTestId(list.root), `${list.route} cards root`).toBeVisible()
        await expect(page.locator('table'), `${list.route}: no table at ${size.width}`).toHaveCount(
          0,
        )
        await expect(
          page.getByTestId('vaccinations-table'),
          `${list.route}: desktop table testid is gone`,
        ).toHaveCount(0)
        const ids =
          list.route === '/vaccinations'
            ? cards(page, 'vaccination')
            : list.route === '/appointments'
              ? cards(page, 'appointment')
              : cards(page, 'record')
        await expect(ids, `${list.route} @${size.width}`).toHaveCount(list.expected)
        await expectNoHorizontalOverflow(page, `${list.route} @${size.width}`)
      }
    }
  })

  test('the pet-scoped section routes render the same card lists', async ({ page }) => {
    await seedCardsHousehold(page)

    await openMobile(page, `/pets/${BELLA.id}/vaccinations`)
    await expect(page.getByTestId('vaccinations-cards')).toBeVisible()
    await expect(page.getByTestId('vaccinations-table')).toHaveCount(0)
    await expect(cards(page, 'vaccination')).toHaveCount(2)
    await expect(page.getByTestId('mobile-scope-label')).toHaveText('Bella')
    await expectNoHorizontalOverflow(page, 'pet vaccinations')

    await openMobile(page, `/pets/${BELLA.id}/appointments`)
    await expect(page.getByTestId('appointments-cards')).toBeVisible()
    await expect(page.getByTestId('appointments-table')).toHaveCount(0)
    await expect(cards(page, 'appointment')).toHaveCount(1)
    await expectNoHorizontalOverflow(page, 'pet appointments')

    await openMobile(page, `/pets/${BELLA.id}/records`)
    await expect(page.getByTestId('records-cards')).toBeVisible()
    await expect(page.getByTestId('records-list')).toHaveCount(0)
    await expect(cards(page, 'record')).toHaveCount(1)
    await expectNoHorizontalOverflow(page, 'pet records')
  })

  test('count parity: the cards match the desktop rows for the same data', async ({ page }) => {
    await seedCardsHousehold(page)

    const lists = [
      { route: '/vaccinations', prefix: 'vaccination-row-', kind: 'vaccination' },
      { route: '/appointments', prefix: 'appointment-row-', kind: 'appointment' },
      { route: '/records', prefix: 'record-row-', kind: 'record' },
    ] as const

    for (const list of lists) {
      await page.setViewportSize(DESKTOP)
      await openApp(page, list.route)
      const rows = page.locator(`[data-testid^="${list.prefix}"]`)
      await expect(rows.first(), `${list.route}: desktop rows`).toBeVisible()
      const desktopRows = await rows.count()

      await page.setViewportSize(PHONE)
      const mobileCards = cards(page, list.kind)
      await expect(mobileCards.first(), `${list.route}: phone cards`).toBeVisible()
      expect(await mobileCards.count(), `${list.route}: cards === desktop rows`).toBe(desktopRows)
      // And the count survives the other direction (resize does not duplicate).
      await page.setViewportSize(SMALL_PHONE)
      await expect(mobileCards.first(), `${list.route}: phone cards at 360`).toBeVisible()
      expect(await mobileCards.count(), `${list.route}: cards at 360`).toBe(desktopRows)
    }
  })

  test('each card carries the same field text as its desktop row', async ({ page }) => {
    await seedCardsHousehold(page)

    // Vaccinations: pet, vaccine, given, next due, status.
    await page.setViewportSize(DESKTOP)
    await openApp(page, '/vaccinations')
    const doseRow = page.getByTestId(`vaccination-row-${RABIES_ID}`)
    const doseCells = doseRow.locator('td')
    const doseFields = await doseCells.evaluateAll((cells) =>
      cells.slice(0, 5).map((cell) => cell.textContent?.trim() ?? ''),
    )
    await page.setViewportSize(PHONE)
    const doseCard = page.getByTestId(`vaccination-card-${RABIES_ID}`)
    await expect(doseCard).toBeVisible()
    for (const field of doseFields) {
      expect(field, 'vaccination field is non-empty').not.toBe('')
      await expect(doseCard).toContainText(field)
    }

    // Appointments: when, pet, clinic, purpose, status.
    await page.setViewportSize(DESKTOP)
    await openApp(page, '/appointments')
    const visitRow = page.getByTestId(`appointment-row-${UPCOMING_ID}`)
    const visitFields = await visitRow
      .locator('td')
      .evaluateAll((cells) => cells.slice(0, 5).map((cell) => cell.textContent?.trim() ?? ''))
    await page.setViewportSize(PHONE)
    const visitCard = page.getByTestId(`appointment-card-${UPCOMING_ID}`)
    await expect(visitCard).toBeVisible()
    for (const field of visitFields) {
      expect(field, 'appointment field is non-empty').not.toBe('')
      await expect(visitCard).toContainText(field)
    }

    // Health records: date, pet, note (+ diagnosis/Rx), vet, treatment.
    await page.setViewportSize(DESKTOP)
    await openApp(page, '/records')
    const recordRow = page.getByTestId(`record-row-${OTITIS_ID}`)
    const recordFields = await recordRow
      .locator('td')
      .evaluateAll((cells) => cells.slice(0, 5).map((cell) => cell.textContent?.trim() ?? ''))
    await page.setViewportSize(PHONE)
    const recordCard = page.getByTestId(`record-card-${OTITIS_ID}`)
    await expect(recordCard).toBeVisible()
    // The row's note cell bundles title + diagnosis + Rx with no separator and
    // the card lays them out in another order; assert the fields themselves.
    expect(recordFields[0], 'record date').not.toBe('')
    await expect(recordCard).toContainText(recordFields[0]!)
    for (const fragment of [
      'Bella',
      'Bacterial otitis',
      'Otitis externa',
      'Rx Otomax',
      'Dr. Lin',
      'Ear flush and recheck in 10 days',
    ]) {
      await expect(recordCard).toContainText(fragment)
    }
  })

  test('the phone card lists keep the same records under a filter', async ({ page }) => {
    await seedCardsHousehold(page)

    await page.setViewportSize(DESKTOP)
    await openApp(page, '/vaccinations?status=overdue')
    // The filter is the pet's worst current status (R1), not the dose chip:
    // both of Bella's doses match "overdue".
    const overdueRows = await page.locator('[data-testid^="vaccination-row-"]').count()
    expect(overdueRows).toBe(2)
    await page.setViewportSize(PHONE)
    await expect(cards(page, 'vaccination'), 'filtered cards at 390').toHaveCount(overdueRows)

    await page.setViewportSize(DESKTOP)
    await openApp(page, '/records?q=otitis')
    const filteredRows = await page.locator('[data-testid^="record-row-"]').count()
    expect(filteredRows).toBe(1)
    await page.setViewportSize(PHONE)
    await expect(cards(page, 'record'), 'filtered record cards at 390').toHaveCount(filteredRows)
  })
})

/* ------------------------------------------------------------------ sheets */

test.describe('bottom sheets', () => {
  // The sheet slides in for 200 ms; measure the settled surface.
  test.use({ reducedMotion: 'reduce' })

  test('a vaccination card opens the actions as a full-width bottom sheet', async ({ page }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/vaccinations')

    await page.getByTestId(`vaccination-card-${RABIES_ID}`).click()
    const sheet = page.getByTestId('vaccination-actions-dialog')
    await expect(sheet).toBeVisible()
    await settleSheet(page)
    const box = await expectBottomSheet(sheet, 'vaccination actions')
    expect(box.height, 'sheet shorter than the viewport').toBeLessThan(box.viewportHeight)

    const footer = sheet.locator('[data-slot="dialog-footer"]')
    await expect(footer).toBeVisible()
    expect(await footer.evaluate((element) => getComputedStyle(element).position)).toBe('sticky')
    await expectSheetTouchTargets(sheet, 'vaccination actions')

    // The actions themselves still work: Edit opens the dose form in a sheet.
    await page.getByTestId(`vaccination-manage-edit-${RABIES_ID}`).click()
    const form = page.getByTestId('vaccination-form')
    await expect(form).toBeVisible()
    await expect(page.locator('[data-sheet="bottom"]')).toHaveCount(1)
    await page.getByTestId('vaccination-next-due').fill(localDateISO(400))
    await page.getByTestId('vaccination-submit').click()
    await expect(form).toBeHidden()
    // The edited dose stays current and reads up to date.
    await expect(page.getByTestId(`vaccination-card-${RABIES_ID}`)).toContainText('Up to date')
  })

  test('a health record card opens a scrollable sheet with a sticky, safe-area footer', async ({
    page,
  }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/records', SMALL_PHONE)
    // A notched phone: 47 px top inset, 34 px bottom inset.
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--safe-top', '47px')
      document.documentElement.style.setProperty('--safe-bottom', '34px')
    })

    await page.getByTestId(`record-card-${OTITIS_ID}`).click()
    const sheet = page.getByTestId('record-form')
    await expect(sheet).toBeVisible()
    await settleSheet(page)
    const box = await expectBottomSheet(sheet, 'record form')
    expect(box.height, 'never taller than the visual viewport').toBeLessThanOrEqual(
      SMALL_PHONE.height - 47 + 1,
    )

    const scroll = await sheet.evaluate((element) => ({
      overflowY: getComputedStyle(element).overflowY,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
    }))
    expect(scroll.overflowY, 'the sheet is the scroll pane').toBe('auto')
    expect(scroll.scrollHeight, 'the form body overflows').toBeGreaterThan(scroll.clientHeight)

    const footer = sheet.locator('[data-slot="dialog-footer"]')
    await expect(footer).toBeVisible()
    expect(await footer.evaluate((element) => getComputedStyle(element).position)).toBe('sticky')
    const before = await footer.boundingBox()
    expect(before, 'footer box').not.toBeNull()
    expect(before!.y + before!.height, 'footer inside the viewport').toBeLessThanOrEqual(
      SMALL_PHONE.height + 1,
    )
    const footerPadding = await footer.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).paddingBottom),
    )
    expect(footerPadding, 'safe-area padding inside the action bar').toBeGreaterThanOrEqual(34)

    await sheet.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await page.waitForTimeout(60)
    const after = await footer.boundingBox()
    expect(after, 'footer box after scrolling').not.toBeNull()
    expect(after!.y, 'footer stays pinned while the body scrolls').toBeCloseTo(before!.y, 0)
    expect(after!.y + after!.height, 'footer still inside the viewport').toBeLessThanOrEqual(
      SMALL_PHONE.height + 1,
    )

    await expectSheetTouchTargets(sheet, 'record form')
  })

  test('a scheduled visit opens the actions sheet and can be completed', async ({ page }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/appointments')

    await page.getByTestId(`appointment-card-${UPCOMING_ID}`).click()
    const sheet = page.getByTestId('appointment-actions-dialog')
    await expect(sheet).toBeVisible()
    await settleSheet(page)
    await expectBottomSheet(sheet, 'appointment actions')
    await expectSheetTouchTargets(sheet, 'appointment actions')

    await page.getByTestId(`appointment-complete-${UPCOMING_ID}`).click()
    await expect(page.getByTestId('appointments-announcement')).toContainText(
      'Appointment marked completed.',
    )
    // The page moves to Past, where the completed visit renders as a card with
    // its terminal fact and no action.
    const completed = page.getByTestId(`appointment-card-${UPCOMING_ID}`)
    await expect(completed).toBeVisible()
    await expect(completed).toHaveAttribute('data-status', 'completed')
    await expect(completed).toContainText('Completed')
    await expect(completed).toContainText('Closed')
  })
})

/* ------------------------------------------------------- flow reachability */

test.describe('filters, sort and entry points on phones', () => {
  test('the vaccination filter and sort stay reachable at 390', async ({ page }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/vaccinations')

    await page.getByTestId('vaccinations-filter-status').selectOption('overdue')
    await expect(page.getByTestId('vaccinations-count')).toContainText('2 of 3 doses')
    await expect(cards(page, 'vaccination')).toHaveCount(2)
    await page.getByTestId('vaccinations-clear-filters').click()
    await expect(cards(page, 'vaccination')).toHaveCount(3)

    await page.getByTestId('vaccinations-cards-sort').selectOption('status')
    await expect(page).toHaveURL(/sort=status/u)
    await page.getByTestId('vaccinations-cards-sort-dir').click()
    await expect(page).toHaveURL(/dir=desc/u)
  })

  test('the appointment segment and sort stay reachable at 390', async ({ page }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/appointments')

    await page.getByTestId('appointments-status-past').click()
    await expect(cards(page, 'appointment')).toHaveCount(1)
    await expect(page.getByTestId(`appointment-card-${CLOSED_ID}`)).toBeVisible()
    await page.getByTestId('appointments-status-upcoming').click()
    await expect(cards(page, 'appointment')).toHaveCount(2)

    await page.getByTestId('appointments-cards-sort').selectOption('clinic')
    await expect(page).toHaveURL(/sort=clinic/u)
    await page.getByTestId('appointments-cards-sort-dir').click()
    await expect(page).toHaveURL(/dir=desc/u)
  })

  test('the record search and sort stay reachable at 390', async ({ page }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/records')

    await page.locator('#records-search').fill('otitis')
    await expect(cards(page, 'record')).toHaveCount(1)
    await expect(page.getByTestId(`record-card-${OTITIS_ID}`)).toBeVisible()
    await page.getByTestId('records-clear-filters').click()
    await expect(cards(page, 'record')).toHaveCount(2)

    await page.getByTestId('records-cards-sort').selectOption('title')
    await expect(page).toHaveURL(/sort=title/u)
    await page.getByTestId('records-cards-sort-dir').click()
    await expect(page).toHaveURL(/dir=desc/u)
  })

  test('vaccination add, edit and delete still work from the phone card list', async ({ page }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/vaccinations')
    await expect(cards(page, 'vaccination')).toHaveCount(3)

    // Add through the page's primary action (the dialog is a sheet too).
    await page.getByTestId('vaccination-add').click()
    await expect(page.getByTestId('vaccination-form')).toBeVisible()
    await expect(page.locator('[data-sheet="bottom"]')).toHaveCount(1)
    await page.getByTestId('vaccination-pet').selectOption(BELLA.id)
    await page.getByTestId('vaccination-vaccine').selectOption('vaccine-rabies')
    await page.getByTestId('vaccination-date').fill(localDateISO(0))
    await page.getByTestId('vaccination-next-due').fill(localDateISO(365))
    await page.getByTestId('vaccination-submit').click()
    await expect(page.getByTestId('vaccination-form')).toBeHidden()
    await expect(cards(page, 'vaccination')).toHaveCount(4)

    // Edit a current dose: its chip moves out of "Due soon".
    await page.getByTestId(`vaccination-card-${DHPP_ID}`).click()
    await page.getByTestId(`vaccination-manage-edit-${DHPP_ID}`).click()
    await expect(page.getByTestId('vaccination-form')).toBeVisible()
    await page.getByTestId('vaccination-next-due').fill(localDateISO(300))
    await page.getByTestId('vaccination-submit').click()
    await expect(page.getByTestId('vaccination-form')).toBeHidden()
    await expect(page.getByTestId(`vaccination-card-${DHPP_ID}`)).toContainText('Up to date')

    // Delete the same dose; the list must lose exactly that record.
    await page.getByTestId(`vaccination-card-${DHPP_ID}`).click()
    await page.getByTestId(`vaccination-manage-edit-${DHPP_ID}`).click()
    await page.getByTestId('vaccination-delete').click()
    await expect(page.getByTestId('vaccination-delete')).toContainText('Delete permanently')
    await page.getByTestId('vaccination-delete').click()
    await expect(page.getByTestId('vaccination-form')).toBeHidden()
    await expect(page.getByTestId(`vaccination-card-${DHPP_ID}`)).toHaveCount(0)
    await expect(cards(page, 'vaccination')).toHaveCount(3)
  })

  test('a health record can be corrected and deleted from the phone card list', async ({
    page,
  }) => {
    await seedCardsHousehold(page)
    await openMobile(page, '/records')

    await page.getByTestId(`record-card-${OTITIS_ID}`).click()
    const sheet = page.getByTestId('record-form')
    await expect(sheet).toBeVisible()
    await page.locator('#record-condition').fill('Bacterial otitis (resolved)')
    await page.getByTestId('record-submit').click()
    await expect(sheet).toBeHidden()
    await expect(page.getByTestId(`record-card-${OTITIS_ID}`)).toContainText(
      'Bacterial otitis (resolved)',
    )

    await page.getByTestId(`record-card-${OTITIS_ID}`).click()
    await expect(page.getByTestId('record-form')).toBeVisible()
    await page.getByTestId('record-delete').click()
    await expect(page.getByTestId('record-delete')).toContainText('Delete permanently')
    await page.getByTestId('record-delete').click()
    await expect(page.getByTestId('record-form')).toBeHidden()
    await expect(page.getByTestId(`record-card-${OTITIS_ID}`)).toHaveCount(0)
    await expect(cards(page, 'record')).toHaveCount(1)
  })

  test('the empty states still render on phones', async ({ page }) => {
    await seedHousehold(page, { pets: [BELLA] })

    await openMobile(page, '/vaccinations')
    await expect(page.getByTestId('vaccinations-empty')).toBeVisible()

    await openMobile(page, '/records')
    await expect(page.getByTestId('records-empty')).toBeVisible()

    await openMobile(page, '/appointments')
    await expect(page.getByTestId('appointments-empty')).toBeVisible()
  })
})

/* ----------------------------------------------------------- desktop guard */

test.describe('desktop is untouched', () => {
  test('the committed tables render at 1024 and 1440, with no card list', async ({ page }) => {
    await seedCardsHousehold(page)

    for (const size of [DESKTOP, DESKTOP_FLOOR]) {
      await page.setViewportSize(size)
      await openApp(page, '/vaccinations')
      await expect(page.getByTestId('vaccinations-table')).toBeVisible()
      await expect(cards(page, 'vaccination')).toHaveCount(0)
      await expect(page.getByTestId(`vaccination-manage-${RABIES_ID}`)).toBeVisible()

      await openApp(page, '/appointments')
      await expect(page.getByTestId('appointments-table')).toBeVisible()
      await expect(cards(page, 'appointment')).toHaveCount(0)
      await expect(page.getByTestId(`appointment-actions-${UPCOMING_ID}`)).toBeVisible()

      await openApp(page, '/records')
      await expect(page.getByTestId('records-list')).toBeVisible()
      await expect(cards(page, 'record')).toHaveCount(0)
      await expect(page.getByTestId(`record-edit-${OTITIS_ID}`)).toBeVisible()

      // The dialogs are still the committed centered dialog above 768 px.
      await openApp(page, '/vaccinations')
      await page.getByTestId(`vaccination-manage-${RABIES_ID}`).click()
      const dialog = page.getByTestId('vaccination-actions-dialog')
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAttribute('data-slot', 'dialog-content')
      await expect(dialog).not.toHaveAttribute('data-sheet', 'bottom')
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  })
})

/* ------------------------------------------------------------------- shots */

test.describe('mobile cards @shots', () => {
  test('captures the three lists at 390 light, one dark and an open sheet', async ({ page }) => {
    await seedCardsHousehold(page)

    async function shot(name: string): Promise<void> {
      await page.waitForTimeout(250)
      await page.screenshot({ path: path.join(SHOTS_DIR, name), animations: 'disabled' })
    }

    await openMobile(page, '/vaccinations')
    await expect(page.getByTestId('vaccinations-cards')).toBeVisible()
    await shot('t26-mobile-cards-vaccinations-390-light.png')

    await openMobile(page, '/appointments')
    await expect(page.getByTestId('appointments-cards')).toBeVisible()
    await shot('t26-mobile-cards-appointments-390-light.png')

    await openMobile(page, '/records')
    await expect(page.getByTestId('records-cards')).toBeVisible()
    await shot('t26-mobile-cards-records-390-light.png')

    // 390 dark — the approved dark palette on the records card list.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'dark')
    })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await expect(page.getByTestId('records-cards')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/dark/u)
    await shot('t26-mobile-cards-records-390-dark.png')

    // One open sheet: the record form, full width and bottom-anchored.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'light')
    })
    await page.emulateMedia({ colorScheme: 'light' })
    await openMobile(page, '/records')
    await page.getByTestId(`record-card-${OTITIS_ID}`).click()
    await expect(page.getByTestId('record-form')).toBeVisible()
    await expect(page.getByTestId('record-form')).toHaveAttribute('data-sheet', 'bottom')
    await shot('t26-mobile-cards-record-sheet-390-light.png')
  })
})
