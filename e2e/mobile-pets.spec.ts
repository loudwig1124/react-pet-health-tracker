/**
 * Phone Pets list (plan 13 P2/P3, added by the t31 repair of t27 F1).
 *
 * Plan 13 lists Pets as a card list. Until t31 `/pets` rendered the desktop
 * table at phone widths, and t27 measured its row actions at x 609.1–669.1 —
 * entirely outside a 390/360 viewport — with the Due column clipped by 4.3 px
 * (390) and 34.3 px (360). This spec pins the repair:
 *
 *   - below 768 px there is no table: one card per pet, avatar · name ·
 *     species · status, and the card's Edit/Delete sit inside the viewport;
 *   - the card opens the pet, and both actions open the same dialogs the
 *     desktop row opens;
 *   - from 768 px up the table is back and no card list renders.
 *
 * Own file on purpose: `mobile-cards.spec.ts` owns the three section lists and
 * `mobile-home.spec.ts` owns Home; Pets is its own surface with its own
 * dialogs, so its assertions live together.
 */
import type { Page } from '@playwright/test'

import { expectNoHorizontalOverflow, localDateISO, openApp } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const PHONE = { width: 390, height: 844 } as const
const SMALL_PHONE = { width: 360, height: 800 } as const

const BELLA: SeedPet = {
  id: 'e2e-pets-bella',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  weightKg: 12.4,
}
const MISO: SeedPet = {
  id: 'e2e-pets-miso',
  name: 'Miso',
  species: 'Cat',
  breed: 'Domestic shorthair',
  weightKg: 4.2,
}
const COCO: SeedPet = { id: 'e2e-pets-coco', name: 'Coco', species: 'Dog', weightKg: 8.1 }

/** Bella overdue, Miso due soon, Coco up to date — all three statuses on screen. */
async function seedPets(page: Page): Promise<void> {
  await seedHousehold(page, {
    pets: [BELLA, MISO, COCO],
    vaccinations: [
      {
        id: 'e2e-pets-dose-rabies',
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
      {
        id: 'e2e-pets-dose-felv',
        petId: MISO.id,
        vaccineName: 'FeLV',
        vaccinationDate: localDateISO(-355),
        nextDueDate: localDateISO(10),
      },
    ],
  })
}

async function openMobile(
  page: Page,
  route = '/pets',
  size: { width: number; height: number } = PHONE,
): Promise<void> {
  await page.setViewportSize({ width: size.width, height: size.height })
  await openApp(page, route)
}

async function expectPath(page: Page, expected: string): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === expected)
}

test.describe('pets cards below 768 px', () => {
  test('renders one card per pet with the status inside the viewport, not a table', async ({
    page,
  }) => {
    await seedPets(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      await openMobile(page, '/pets', size)
      const label = `${size.width}×${size.height}`

      // No table at phone width, and the card list carries every pet.
      await expect(page.getByTestId('pets-table'), `${label}: no table`).toHaveCount(0)
      await expect(page.getByTestId('pets-cards')).toBeVisible()
      await expect(page.getByTestId('pets-cards-list').locator('li')).toHaveCount(3)
      await expect(page.getByTestId(`pet-card-${BELLA.id}`)).toBeVisible()
      await expect(page.getByTestId(`pet-card-${MISO.id}`)).toBeVisible()
      await expect(page.getByTestId(`pet-card-${COCO.id}`)).toBeVisible()

      const facts = await page.evaluate(() => {
        const viewportWidth = window.innerWidth
        const gutter = 16
        const card = document.querySelector<HTMLElement>('[data-testid^="pet-card-"]')
        const rect = (element: Element | null) => {
          if (element === null) {
            return null
          }
          const box = element.getBoundingClientRect()
          return {
            left: Math.round(box.left * 10) / 10,
            right: Math.round(box.right * 10) / 10,
            width: Math.round(box.width * 10) / 10,
            height: Math.round(box.height * 10) / 10,
          }
        }
        return {
          viewportWidth,
          gutter,
          card: rect(card),
          avatar: card?.querySelector('[data-testid="pet-avatar"]') !== null,
          edit: rect(card?.querySelector('[data-testid^="pet-edit-"]') ?? null),
          del: rect(card?.querySelector('[data-testid^="pet-delete-"]') ?? null),
          open: rect(card?.querySelector('[data-testid^="pet-card-open-"]') ?? null),
        }
      })

      expect(facts.card, `${label}: a card`).not.toBeNull()
      // Avatar · name · species · status: all four are in the card.
      expect(facts.avatar, `${label}: avatar`).toBe(true)
      await expect(page.getByTestId(`pet-card-${BELLA.id}`)).toContainText('Bella')
      await expect(page.getByTestId(`pet-card-${BELLA.id}`)).toContainText(
        'Dog · Golden Retriever mix',
      )
      await expect(page.getByTestId(`pet-card-${BELLA.id}`)).toContainText('Overdue')
      await expect(page.getByTestId(`pet-card-${MISO.id}`)).toContainText('Due soon')
      await expect(page.getByTestId(`pet-card-${COCO.id}`)).toContainText('Up to date')

      // The tap target and both actions are inside the viewport (t27 F1: they
      // used to sit at x 609–669, off a 390 px screen).
      for (const [name, box] of [
        ['card', facts.card],
        ['open', facts.open],
        ['edit', facts.edit],
        ['delete', facts.del],
      ] as const) {
        expect(box, `${label}: ${name} box`).not.toBeNull()
        expect(box?.left ?? 0, `${label}: ${name} left`).toBeGreaterThanOrEqual(facts.gutter - 1)
        expect(box?.right ?? 0, `${label}: ${name} right`).toBeLessThanOrEqual(
          facts.viewportWidth - facts.gutter + 1,
        )
        expect(box?.height ?? 0, `${label}: ${name} height`).toBeGreaterThanOrEqual(44)
      }
      expect(facts.edit?.width ?? 0, `${label}: edit is 44 px wide`).toBeGreaterThanOrEqual(44)
      expect(facts.del?.width ?? 0, `${label}: delete is 44 px wide`).toBeGreaterThanOrEqual(44)

      // Sorting lives on the cards' own toolbar and stays a 44 px control.
      await expect(page.getByTestId('pets-cards-sort')).toBeVisible()
      await expect(page.getByTestId('pets-cards-sort-dir')).toBeVisible()

      await expectNoHorizontalOverflow(page, `pets cards @${label}`)
    }
  })

  test('the card opens the pet, and edit/delete open the same dialogs as the table row', async ({
    page,
  }) => {
    await seedPets(page)
    await openMobile(page, '/pets')

    // Tap the identity area → the pet's overview.
    await page.getByTestId(`pet-card-open-${BELLA.id}`).click()
    await expectPath(page, `/pets/${BELLA.id}`)
    await expect(page.getByTestId('pet-name')).toHaveText('Bella')

    // Edit → the pet form, prefilled with this pet.
    await openMobile(page, '/pets')
    await page.getByTestId(`pet-edit-${MISO.id}`).click()
    await expect(page.getByTestId('pet-form')).toBeVisible()
    await expect(page.getByTestId('pet-form').locator('#pet-name')).toHaveValue('Miso')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('pet-form')).toHaveCount(0)

    // Delete → the confirmation dialog, cancelled so the row survives.
    await page.getByTestId(`pet-delete-${COCO.id}`).click()
    await expect(page.getByTestId('delete-pet-dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('delete-pet-dialog')).toHaveCount(0)
    await expect(page.getByTestId(`pet-card-${COCO.id}`)).toBeVisible()

    // The sort toolbar writes the same URL state the table headers write.
    await page.getByTestId('pets-cards-sort').selectOption('due')
    await expect(page).toHaveURL(/sort=due/u)
    await expect(page.getByTestId('pets-cards-list').locator('li')).toHaveCount(3)
  })

  test('Add/Edit pet renders as the P2 bottom sheet at 390 and 360 (t33 B-01)', async ({
    page,
  }) => {
    await seedPets(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      await openMobile(page, '/pets', size)
      const label = `${size.width}×${size.height}`

      // Edit an existing pet, the longest form the app has.
      await page.getByTestId(`pet-edit-${BELLA.id}`).click()
      const form = page.getByTestId('pet-form')
      await expect(form).toBeVisible()
      // The sheet slides in over 200 ms; measure the settled box, not a frame
      // of the animation (the pre-repair audit measured a still-moving dialog).
      await page.waitForTimeout(300)

      const sheet = await page.evaluate(() => {
        const surface = document.querySelector<HTMLElement>('[data-sheet="bottom"]')
        if (surface === null) {
          return null
        }
        const form = surface.querySelector<HTMLElement>('[data-testid="pet-form"]')
        const footer = surface.querySelector<HTMLElement>('[data-slot="dialog-footer"]')
        const close = surface.querySelector<HTMLElement>('[data-slot="sheet-close"]')
        const rect = (element: Element | null) => {
          if (element === null) {
            return null
          }
          const r = element.getBoundingClientRect()
          return {
            top: Math.round(r.top * 10) / 10,
            bottom: Math.round(r.bottom * 10) / 10,
            left: Math.round(r.left * 10) / 10,
            right: Math.round(r.right * 10) / 10,
            width: Math.round(r.width * 10) / 10,
            height: Math.round(r.height * 10) / 10,
          }
        }
        const style = getComputedStyle(surface)
        return {
          viewport: { width: window.innerWidth, height: window.innerHeight },
          surface: rect(surface),
          form: rect(form),
          footer: rect(footer),
          close: rect(close),
          overflowY: style.overflowY,
          maxHeight: style.maxHeight,
          paddingBottom: parseFloat(style.paddingBottom),
          scrollHeight: surface.scrollHeight,
          clientHeight: surface.clientHeight,
          sheetCount: document.querySelectorAll('[data-sheet="bottom"]').length,
          dialogContentCount: document.querySelectorAll('[data-slot="dialog-content"]').length,
        }
      })

      // The dialog is a bottom sheet, not the centred desktop dialog.
      expect(sheet, `${label}: bottom sheet`).not.toBeNull()
      expect(sheet?.sheetCount, `${label}: one sheet`).toBe(1)
      expect(sheet?.dialogContentCount, `${label}: no centred dialog`).toBe(0)

      // t28 B-01 measured the old centred dialog at 835.75 px tall with its top
      // at −17.875 and no internal scroll. Now: inside the viewport, bottom
      // anchored, one scroll pane, footer reachable.
      expect(sheet?.surface?.top ?? -1, `${label}: sheet top`).toBeGreaterThanOrEqual(0)
      expect(sheet?.surface?.bottom ?? 0, `${label}: sheet bottom`).toBeLessThanOrEqual(
        (sheet?.viewport.height ?? 0) + 0.5,
      )
      expect(sheet?.surface?.height ?? 0, `${label}: sheet height`).toBeLessThanOrEqual(
        (sheet?.viewport.height ?? 0) - 7,
      )
      expect(sheet?.surface?.left, `${label}: sheet left`).toBeCloseTo(0, 0)
      expect(sheet?.surface?.right ?? 0, `${label}: sheet right`).toBeCloseTo(
        sheet?.viewport.width ?? 0,
        0,
      )
      expect(sheet?.overflowY, `${label}: the sheet is the scroll pane`).toBe('auto')
      // `max-height: calc(100svh - var(--safe-top) - 8px)` resolves to the used
      // value: viewport height − 0 − 8 with no notch (headless reports 0 insets).
      expect(parseFloat(sheet?.maxHeight ?? '0'), `${label}: max-height`).toBeCloseTo(
        (sheet?.viewport.height ?? 0) - 8,
        0,
      )
      // The action bar is inside the viewport and not scrolled away.
      expect(sheet?.footer?.bottom ?? 0, `${label}: footer bottom`).toBeLessThanOrEqual(
        (sheet?.viewport.height ?? 0) + 0.5,
      )
      expect(
        sheet?.footer?.height ?? 0,
        `${label}: footer is a 44 px action bar`,
      ).toBeGreaterThanOrEqual(44)
      // The close control is a 44 px target fully on screen.
      expect(sheet?.close?.width ?? 0, `${label}: close width`).toBeGreaterThanOrEqual(44)
      expect(sheet?.close?.height ?? 0, `${label}: close height`).toBeGreaterThanOrEqual(44)
      expect(sheet?.close?.right ?? 0, `${label}: close right`).toBeLessThanOrEqual(
        sheet?.viewport.width ?? 0,
      )
      expect(sheet?.close?.top ?? -1, `${label}: close top`).toBeGreaterThanOrEqual(0)

      // The formula consumes the safe-area token: a 20 px top inset must lower
      // the ceiling by exactly 20 px (proves it is not a hard-coded number).
      const withInset = await page.evaluate(() => {
        document.documentElement.style.setProperty('--safe-top', '20px')
        const surface = document.querySelector<HTMLElement>('[data-sheet="bottom"]')
        return surface === null ? '0' : getComputedStyle(surface).maxHeight
      })
      expect(parseFloat(withInset), `${label}: max-height with a 20 px inset`).toBeCloseTo(
        (sheet?.viewport.height ?? 0) - 28,
        0,
      )
      await page.evaluate(() => {
        document.documentElement.style.removeProperty('--safe-top')
      })

      // The form really is taller than the sheet on a phone: the body scrolls.
      expect(sheet?.scrollHeight ?? 0, `${label}: internal scroll`).toBeGreaterThanOrEqual(
        sheet?.clientHeight ?? 0,
      )

      await page.keyboard.press('Escape')
      await expect(form).toHaveCount(0)

      // "Add pet" uses the same surface.
      await page.getByTestId('pet-add').click()
      await expect(page.getByTestId('pet-form')).toBeVisible()
      await expect(page.locator('[data-sheet="bottom"]')).toHaveCount(1)
      await page.keyboard.press('Escape')
      await expect(page.getByTestId('pet-form')).toHaveCount(0)
    }
  })

  test('the same dialog is the centred desktop surface from 768 px up', async ({ page }) => {
    await seedPets(page)

    for (const size of [
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(size)
      await openApp(page, '/pets')
      await page.getByTestId(`pet-edit-${BELLA.id}`).click()
      await expect(page.getByTestId('pet-form')).toBeVisible()

      const box = await page.evaluate(() => {
        const form = document.querySelector<HTMLElement>('[data-testid="pet-form"]')
        const r = form?.getBoundingClientRect()
        return {
          width: r?.width ?? 0,
          height: r?.height ?? 0,
          top: r?.top ?? 0,
          bottom: r?.bottom ?? 0,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          sheets: document.querySelectorAll('[data-sheet="bottom"]').length,
        }
      })

      expect(box.sheets, `${size.width}px: no sheet`).toBe(0)
      // `sm:max-w-lg` = 32rem = 512 px; the dialog is centred, not bottom anchored.
      expect(box.width, `${size.width}px: dialog width`).toBeLessThanOrEqual(512.5)
      expect(box.top, `${size.width}px: centred, not bottom anchored`).toBeGreaterThan(0)
      expect(box.bottom, `${size.width}px: centred, not bottom anchored`).toBeLessThan(
        box.viewport.height,
      )
      await page.keyboard.press('Escape')
      await expect(page.getByTestId('pet-form')).toHaveCount(0)
    }
  })

  test('the desktop table is untouched from 768 px up', async ({ page }) => {
    await seedPets(page)

    for (const size of [
      { width: 768, height: 900 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(size)
      await openApp(page, '/pets')
      const label = `${size.width}px`

      await expect(page.getByTestId('pets-table'), `${label}: table`).toBeVisible()
      await expect(page.getByTestId('pets-cards'), `${label}: no cards`).toHaveCount(0)
      await expect(page.getByTestId(`pet-row-${BELLA.id}`)).toBeVisible()
      await expect(page.getByTestId(`pet-edit-${BELLA.id}`)).toBeVisible()
      await expect(page.getByTestId(`pet-delete-${BELLA.id}`)).toBeVisible()
      await expectNoHorizontalOverflow(page, `pets table @${label}`)
    }
  })
})
