/**
 * Mobile frame (plan 13, phase **P0**): the shell below 768 px.
 *
 * One breakpoint, additive: below 768 px the frame is the mobile top bar + one
 * scroll pane + the five-item bottom tab bar; from 768 px up the committed
 * desktop shell (rail + band + breadcrumbs + page head) renders untouched.
 *
 * Organised by section so later phases (Home, cards, sheets, the P3 audit) can
 * extend it in place:
 *
 *   frame      the switch itself, the bars' metrics, the 767/768 boundary
 *   tab bar    navigation, aria-current, scoped badges (parity with the band)
 *   scope      Household ⇄ pet mapping, the menu, Escape, focus
 *   targets    44 px boxes, safe-area insets, no sideways scroll
 *   screens    390 light / 390 dark / 360 light + the pet-switched frame
 *
 * The desktop specs stay at ≥900 and are not edited to accommodate this frame.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Locator, Page } from '@playwright/test'

import {
  expectNoHorizontalOverflow,
  localDateISO,
  measureOverflow,
  minutesFromNow,
  openApp,
} from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

export const SHOTS_DIR = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS_DIR, { recursive: true })

const PHONE = { width: 390, height: 844 } as const
const SMALL_PHONE = { width: 360, height: 800 } as const

const BELLA: SeedPet = {
  id: 'e2e-mobile-bella',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  dateOfBirth: localDateISO(-1300),
  weightKg: 12.4,
}
const MISO: SeedPet = {
  id: 'e2e-mobile-miso',
  name: 'Miso',
  species: 'Cat',
  breed: 'Domestic shorthair',
  weightKg: 4.2,
}
const COCO: SeedPet = { id: 'e2e-mobile-coco', name: 'Coco', species: 'Dog', weightKg: 8.1 }

/**
 * Bella carries one overdue + one due-soon dose, Miso one due-soon dose and Coco
 * none — so every status dot the dropdown can draw is on screen, and the scoped
 * badge numbers differ from the household ones (the parity check has teeth).
 */
async function seedMobileHousehold(page: Page): Promise<void> {
  await seedHousehold(page, {
    pets: [BELLA, MISO, COCO],
    vaccinations: [
      {
        id: 'e2e-mobile-dose-rabies',
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
      {
        id: 'e2e-mobile-dose-dhpp',
        petId: BELLA.id,
        vaccineName: 'DHPP',
        vaccinationDate: localDateISO(-370),
        nextDueDate: localDateISO(8),
      },
      {
        id: 'e2e-mobile-dose-felv',
        petId: MISO.id,
        vaccineName: 'FeLV',
        vaccinationDate: localDateISO(-355),
        nextDueDate: localDateISO(10),
      },
    ],
    appointments: [
      {
        id: 'e2e-mobile-visit-bella',
        petId: BELLA.id,
        scheduledAt: minutesFromNow(3 * 24 * 60).toISOString(),
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: 'Annual wellness check',
      },
      {
        id: 'e2e-mobile-visit-miso',
        petId: MISO.id,
        scheduledAt: minutesFromNow(10 * 24 * 60).toISOString(),
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: 'Dental cleaning',
      },
    ],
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

/** The path only — the query string is state, not the destination. */
async function expectPath(page: Page, expected: string): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === expected)
}

/** Every control the two bars expose, with its measured box. */
async function barControls(page: Page): Promise<{ id: string; width: number; height: number }[]> {
  return page
    .locator(
      '[data-testid="mobile-top-bar"] button, [data-testid="mobile-top-bar"] a, [data-testid="mobile-tab-bar"] a',
    )
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect()
        return {
          id: node.getAttribute('data-testid') ?? node.getAttribute('aria-label') ?? '?',
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        }
      }),
    )
}

/**
 * "The Vaccinations records are on screen" — representation-agnostic on purpose.
 * P0 renders the desktop table at phone widths; P2 (t26) replaces it below
 * 768 px with the card list (`vaccinations-cards`). The readiness signal for a
 * screenshot is the records being there, not which representation won, so this
 * stays green across that hand-off in both directions.
 */
function vaccinationsReady(page: Page): Locator {
  return page.getByTestId('vaccinations-table').or(page.getByTestId('vaccinations-cards')).first()
}

/** The badge on the mobile tab bar or the desktop band — same testids, one rule. */
async function badgeCount(page: Page, kind: 'vaccinations' | 'appointments'): Promise<string> {
  const badge = page.getByTestId(`nav-badge-${kind}`)
  // The badge is a lazy Suspense island: wait for it rather than racing it.
  await expect(badge).toBeVisible()
  return (await badge.getAttribute('data-count')) ?? ''
}

/* ------------------------------------------------------------------- frame */

test.describe('mobile frame', () => {
  test('replaces the rail and the band below 768 px and keeps the bars at 52 + 56 px', async ({
    page,
  }) => {
    await seedMobileHousehold(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      await openMobile(page, '/vaccinations', size)
      await expect(page.getByTestId('header-profile')).toBeVisible()
      const label = `${size.width}×${size.height}`

      // The desktop frame is gone: no pets rail, no five-link band.
      await expect(page.getByTestId('app-sidebar'), `${label}: no rail`).toHaveCount(0)
      await expect(page.getByTestId('topnav'), `${label}: no band`).toHaveCount(0)
      await expect(page.getByTestId('app-header'), `${label}: no desktop header`).toHaveCount(0)

      // …and the mobile frame is here: top bar, one scroll pane, tab bar.
      await expect(page.getByTestId('app-shell')).toHaveAttribute('data-shell', 'mobile')
      await expect(page.getByTestId('mobile-top-bar')).toBeVisible()
      await expect(page.getByTestId('mobile-tab-bar')).toBeVisible()

      const frame = await page.evaluate(() => {
        const box = (testId: string) => {
          const element = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
          if (element === null) {
            return null
          }
          const rect = element.getBoundingClientRect()
          const style = getComputedStyle(element)
          return {
            top: rect.top,
            bottom: rect.bottom,
            height: rect.height,
            width: rect.width,
            paddingLeft: parseFloat(style.paddingLeft),
            paddingRight: parseFloat(style.paddingRight),
          }
        }
        return {
          viewport: { width: window.innerWidth, height: window.innerHeight },
          topBar: box('mobile-top-bar'),
          tabBar: box('mobile-tab-bar'),
          main: box('app-scroll'),
          content: box('app-content'),
          titleLeft:
            document.querySelector('[data-testid="page-title"]')?.getBoundingClientRect().left ??
            null,
        }
      })

      // 52 px bar at the top edge, 56 px bar flush with the bottom edge, and the
      // content pane is exactly what is left between them.
      expect(frame.topBar, `${label}: top bar`).not.toBeNull()
      expect(frame.topBar?.top).toBe(0)
      expect(frame.topBar?.height).toBe(52)
      expect(frame.tabBar, `${label}: tab bar`).not.toBeNull()
      expect(frame.tabBar?.height).toBe(56)
      expect(frame.tabBar?.bottom ?? 0).toBeCloseTo(frame.viewport.height, 1)
      expect(frame.main?.top).toBe(52)
      expect(frame.main?.height ?? 0).toBeCloseTo(frame.viewport.height - 108, 1)
      expect(frame.topBar?.width).toBe(frame.viewport.width)
      expect(frame.tabBar?.width).toBe(frame.viewport.width)

      // 16 px gutter, and the route's h1 starts on it (not on the viewport edge).
      expect(frame.content?.paddingLeft, `${label}: gutter left`).toBe(16)
      expect(frame.content?.paddingRight, `${label}: gutter right`).toBe(16)
      expect(frame.titleLeft).toBeCloseTo(16, 1)

      // The bar's three controls: scope dropdown, theme toggle, avatar.
      await expect(page.getByTestId('mobile-scope-trigger')).toBeVisible()
      await expect(page.getByTestId('header-theme-toggle')).toBeVisible()
      await expect(page.getByTestId('header-profile')).toBeVisible()

      // Five tabs, icon above label, in plan order.
      const tabs = page.locator('[data-testid="mobile-tab-bar"] a')
      await expect(tabs).toHaveCount(5)
      const tabLabels = ['Home', 'Appointments', 'Vaccinations', 'Health Records', 'Journal']
      for (const [index, tabLabel] of tabLabels.entries()) {
        const key = ['home', 'appointments', 'vaccinations', 'records', 'journal'][index]
        await expect(tabs.nth(index)).toContainText(tabLabel)
        await expect(page.getByTestId(`mobile-tab-label-${key}`)).toHaveText(tabLabel)
      }
    }
  })

  test('the top bar theme toggle flips light → dark in one click', async ({ page }) => {
    await seedMobileHousehold(page)
    await openMobile(page, '/vaccinations')

    await expect(page.locator('html')).not.toHaveClass(/dark/u)
    await page.getByTestId('header-theme-toggle').click()
    await expect(page.locator('html')).toHaveClass(/dark/u)
    // The frame survives the theme change (the toggle is not a rerender trap).
    await expect(page.getByTestId('mobile-tab-bar')).toBeVisible()
    await expect(page.getByTestId('mobile-scope-trigger')).toBeVisible()
  })

  test('flips exactly at the 767/768 boundary', async ({ page }) => {
    await seedMobileHousehold(page)

    await openApp(page, '/vaccinations')
    await page.setViewportSize({ width: 767, height: 900 })
    await expect(page.getByTestId('mobile-tab-bar')).toBeVisible()
    await expect(page.getByTestId('app-sidebar')).toHaveCount(0)

    await page.setViewportSize({ width: 768, height: 900 })
    await expect(page.getByTestId('app-sidebar')).toBeVisible()
    await expect(page.getByTestId('mobile-tab-bar')).toHaveCount(0)
  })

  test('the desktop shell renders untouched from 768 px up', async ({ page }) => {
    await seedMobileHousehold(page)
    await openApp(page, `/pets/${BELLA.id}/vaccinations`)

    for (const size of [
      { width: 768, height: 900 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(size)
      const label = `${size.width}px`

      // Rail, band, breadcrumb and page head are all still the desktop frame.
      await expect(page.getByTestId('app-sidebar'), `${label}: rail`).toBeVisible()
      await expect(page.getByTestId('topnav'), `${label}: band`).toBeVisible()
      await expect(page.getByTestId('topnav-vaccinations')).toHaveAttribute('aria-current', 'page')
      await expect(page.getByTestId('page-section')).toContainText('Household')
      await expect(page.getByTestId('page-head')).toBeVisible()
      await expect(page.getByTestId('app-header')).toBeVisible()
      await expect(page.getByTestId('mobile-tab-bar'), `${label}: no mobile bar`).toHaveCount(0)
      await expect(page.getByTestId('mobile-top-bar')).toHaveCount(0)
      await expect(page.getByTestId('header-profile')).toBeVisible()

      const headerHeight = await page
        .getByTestId('app-header')
        .evaluate((element) => element.getBoundingClientRect().height)
      expect(headerHeight, `${label}: the 76 px band row`).toBe(76)
      await expectNoHorizontalOverflow(page, `desktop shell @${label}`)
    }
  })
})

/* ----------------------------------------------------------------- tab bar */

test.describe('mobile tab bar', () => {
  test('every tab navigates to its section and exactly one carries aria-current', async ({
    page,
  }) => {
    await seedMobileHousehold(page)
    await openMobile(page, '/vaccinations')

    const destinations = [
      { tab: 'home', path: '/', title: 'Home' },
      { tab: 'appointments', path: '/appointments', title: 'Appointments' },
      { tab: 'vaccinations', path: '/vaccinations', title: 'Vaccinations' },
      { tab: 'records', path: '/records', title: 'Health Records' },
      { tab: 'journal', path: '/journal', title: 'Journal' },
    ] as const

    // Start from the far end so every click is a real navigation.
    await page.getByTestId('mobile-tab-journal').click()
    await expect(page.getByTestId('page-title')).toHaveText('Journal')

    for (const destination of destinations) {
      await page.getByTestId(`mobile-tab-${destination.tab}`).click()
      await expectPath(page, destination.path)
      await expect(page.getByTestId('page-title')).toHaveText(destination.title)

      const current = page.locator('[data-testid="mobile-tab-bar"] a[aria-current="page"]')
      await expect(current, `${destination.tab}: exactly one current tab`).toHaveCount(1)
      await expect(current).toHaveAttribute('data-testid', `mobile-tab-${destination.tab}`)
      await expectNoHorizontalOverflow(page, `tab ${destination.tab}`)
    }
  })

  test('keeps the pet scope while switching tabs, and Home returns to the pet overview', async ({
    page,
  }) => {
    await seedMobileHousehold(page)
    await openMobile(page, `/pets/${BELLA.id}/vaccinations`)

    await page.getByTestId('mobile-tab-records').click()
    await expectPath(page, `/pets/${BELLA.id}/records`)
    await expect(page.getByTestId('mobile-tab-records')).toHaveAttribute('aria-current', 'page')

    await page.getByTestId('mobile-tab-home').click()
    await expectPath(page, `/pets/${BELLA.id}`)
    // Home is current on the pet overview (the same rule the band uses).
    await expect(page.getByTestId('mobile-tab-home')).toHaveAttribute('aria-current', 'page')
  })

  test('shows the same scoped badge numbers as the desktop band on the same route', async ({
    page,
  }) => {
    await seedMobileHousehold(page)

    for (const route of ['/vaccinations', `/pets/${BELLA.id}/vaccinations`]) {
      // Mobile first: the tab bar's badges.
      await openMobile(page, route, PHONE)
      const mobileVaccinations = await badgeCount(page, 'vaccinations')
      const mobileAppointments = await badgeCount(page, 'appointments')

      // Then the same route in the desktop band, at the desktop size.
      await page.setViewportSize({ width: 1440, height: 900 })
      await expect(page.getByTestId('app-sidebar')).toBeVisible()
      const desktopVaccinations = await badgeCount(page, 'vaccinations')
      const desktopAppointments = await badgeCount(page, 'appointments')

      expect(mobileVaccinations, `${route}: vaccinations badge parity`).toBe(desktopVaccinations)
      expect(mobileAppointments, `${route}: appointments badge parity`).toBe(desktopAppointments)
      // …and the numbers are the fixture's, not two zeroes agreeing with each other.
      if (route === '/vaccinations') {
        expect(mobileVaccinations).toBe('3') // 1 overdue + 2 due soon, all pets
        expect(mobileAppointments).toBe('2')
      } else {
        expect(mobileVaccinations).toBe('2') // Bella: 1 overdue + 1 due soon
        expect(mobileAppointments).toBe('1')
      }
    }
  })
})

/* --------------------------------------------------------------- pet scope */

test.describe('scope switcher', () => {
  test('lists Household plus every pet with its status dot and status word', async ({ page }) => {
    await seedMobileHousehold(page)
    await openMobile(page, '/vaccinations')

    await expect(page.getByTestId('mobile-scope-label')).toHaveText('Household')
    await page.getByTestId('mobile-scope-trigger').click()

    const menu = page.getByTestId('mobile-scope-menu')
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('link')).toHaveCount(4) // Household + three pets
    await expect(page.getByTestId('mobile-scope-household')).toHaveAttribute('aria-current', 'true')

    const pets = [
      { pet: BELLA, status: 'overdue', text: '1 overdue' },
      { pet: COCO, status: 'up_to_date', text: 'Up to date' },
      { pet: MISO, status: 'due_soon', text: '1 due soon' },
    ] as const

    for (const row of pets) {
      const option = page.getByTestId(`mobile-scope-${row.pet.id}`)
      await expect(option).toHaveAttribute('data-status', row.status)
      await expect(option).toContainText(row.pet.name)
      await expect(option).toContainText(row.text)
    }

    // One dot per pet, decorative (its status is the word beside it) and tinted
    // by status: three rows, three different opaque colours.
    const dots = await menu
      .locator('li a > span[aria-hidden="true"].rounded-full')
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const style = getComputedStyle(node)
          return { colour: style.backgroundColor, opacity: style.opacity }
        }),
      )
    expect(dots).toHaveLength(3)
    for (const dot of dots) {
      expect(dot.colour).toMatch(/^rgb/u)
      expect(dot.colour).not.toBe('rgba(0, 0, 0, 0)')
      expect(dot.opacity).toBe('1')
    }
    expect(new Set(dots.map((dot) => dot.colour)).size).toBe(3)
  })

  test('choosing a pet keeps the section; choosing Household returns to it', async ({ page }) => {
    await seedMobileHousehold(page)
    await openMobile(page, '/vaccinations')

    await page.getByTestId('mobile-scope-trigger').click()
    await page.getByTestId(`mobile-scope-${BELLA.id}`).click()
    await expectPath(page, `/pets/${BELLA.id}/vaccinations`)
    await expect(page.getByTestId('mobile-scope-label')).toHaveText('Bella')
    await expect(page.getByTestId('mobile-scope-trigger-dot')).toBeVisible()
    // The section is kept, so the same tab is still the current one.
    await expect(page.getByTestId('mobile-tab-vaccinations')).toHaveAttribute(
      'aria-current',
      'page',
    )

    // Pet → another pet keeps it too.
    await page.getByTestId('mobile-scope-trigger').click()
    await page.getByTestId(`mobile-scope-${MISO.id}`).click()
    await expectPath(page, `/pets/${MISO.id}/vaccinations`)
    await expect(page.getByTestId('mobile-scope-label')).toHaveText('Miso')

    // Household returns to the household route for the same section.
    await page.getByTestId('mobile-scope-trigger').click()
    await page.getByTestId('mobile-scope-household').click()
    await expectPath(page, '/vaccinations')
    await expect(page.getByTestId('mobile-scope-label')).toHaveText('Household')
    await expect(page.getByTestId('mobile-scope-trigger-dot')).toHaveCount(0)
  })

  test('Home switches to the pet overview and back to Household home', async ({ page }) => {
    await seedMobileHousehold(page)
    await openMobile(page, '/')

    await page.getByTestId('mobile-scope-trigger').click()
    await page.getByTestId(`mobile-scope-${BELLA.id}`).click()
    await expectPath(page, `/pets/${BELLA.id}`)

    await page.getByTestId('mobile-scope-trigger').click()
    await page.getByTestId('mobile-scope-household').click()
    await expectPath(page, '/')
  })

  test('closes on Escape without navigating and returns focus to the trigger', async ({ page }) => {
    await seedMobileHousehold(page)
    await openMobile(page, '/vaccinations')

    await page.getByTestId('mobile-scope-trigger').click()
    await expect(page.getByTestId('mobile-scope-menu')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('mobile-scope-menu')).toHaveCount(0)
    await expect(page.getByTestId('mobile-scope-trigger')).toBeFocused()
    await expectPath(page, '/vaccinations')
  })
})

/* ------------------------------------------------ touch targets / safe areas */

test.describe('touch targets and safe areas', () => {
  test('every bar control is at least 44 × 44 px at 390 and 360', async ({ page }) => {
    await seedMobileHousehold(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      await openMobile(page, '/vaccinations', size)
      await expect(page.getByTestId('header-profile')).toBeVisible()

      // Menu rows are controls too: measure them, then close without navigating.
      await page.getByTestId('mobile-scope-trigger').click()
      await expect(page.getByTestId('mobile-scope-menu')).toBeVisible()
      const menuRows = await page
        .locator('[data-testid="mobile-scope-menu"] a')
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const rect = node.getBoundingClientRect()
            return { height: rect.height, width: rect.width }
          }),
        )
      expect(menuRows).toHaveLength(4)
      for (const row of menuRows) {
        expect(row.height, `${size.width}px: dropdown row height`).toBeGreaterThanOrEqual(44)
      }
      await page.keyboard.press('Escape')

      const controls = await barControls(page)
      expect(controls.length, `${size.width}px: bar controls`).toBe(8) // 3 top bar + 5 tabs
      for (const control of controls) {
        expect(control.height, `${control.id} height @${size.width}`).toBeGreaterThanOrEqual(44)
        expect(control.width, `${control.id} width @${size.width}`).toBeGreaterThanOrEqual(44)
      }

      // The tab labels are never clipped: the full section name is visible.
      const labels = await page.locator('[data-testid^="mobile-tab-label-"]').evaluateAll((nodes) =>
        nodes.map((node) => ({
          text: node.textContent ?? '',
          clipped: node.scrollWidth - node.clientWidth,
        })),
      )
      expect(labels).toHaveLength(5)
      for (const label of labels) {
        expect(label.clipped, `${label.text} @${size.width}`).toBeLessThanOrEqual(1)
      }

      await expectNoHorizontalOverflow(page, `mobile shell @${size.width}`)
      const overflow = await measureOverflow(page)
      expect(overflow.viewport).toBe(size.width)
      expect(overflow.document).toBeLessThanOrEqual(1)

      // Every route reachable from the bar is also overflow-free at this width.
      for (const tab of ['home', 'appointments', 'records', 'journal']) {
        await page.getByTestId(`mobile-tab-${tab}`).click()
        await expect(page.getByTestId('page-title')).toBeVisible()
        await expectNoHorizontalOverflow(page, `tab ${tab} @${size.width}`)
      }
    }
  })

  test('the bars add the safe-area insets instead of clipping them', async ({ page }) => {
    await seedMobileHousehold(page)
    await openMobile(page, '/vaccinations')

    const measure = () =>
      page.evaluate(() => {
        const topBar = document.querySelector<HTMLElement>('[data-testid="mobile-top-bar"]')
        const tabBar = document.querySelector<HTMLElement>('[data-testid="mobile-tab-bar"]')
        const main = document.querySelector<HTMLElement>('[data-testid="app-scroll"]')
        const tabLink = tabBar?.querySelector('a')
        return {
          top: topBar?.getBoundingClientRect().height ?? 0,
          topPadding: topBar === null ? 0 : parseFloat(getComputedStyle(topBar).paddingTop),
          bottom: tabBar?.getBoundingClientRect().height ?? 0,
          bottomPadding: tabBar === null ? 0 : parseFloat(getComputedStyle(tabBar).paddingBottom),
          tabBarTop: tabBar?.getBoundingClientRect().top ?? 0,
          tabBarBottom: tabBar?.getBoundingClientRect().bottom ?? 0,
          mainBottom: main?.getBoundingClientRect().bottom ?? 0,
          tabHeight: tabLink?.getBoundingClientRect().height ?? 0,
          viewportHeight: window.innerHeight,
        }
      })

    // Headless Chromium reports 0 insets; the tokens are the only source, so the
    // bars must be exactly their nominal height here.
    const flat = await measure()
    expect(flat.top).toBe(52)
    expect(flat.bottom).toBe(56)
    expect(flat.topPadding).toBe(0)
    expect(flat.bottomPadding).toBe(0)

    // Now pretend a notched phone: 47 px top inset, 34 px home-indicator inset.
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--safe-top', '47px')
      document.documentElement.style.setProperty('--safe-bottom', '34px')
    })
    const notched = await measure()

    expect(notched.top, 'top bar = 52 + 47').toBe(99)
    expect(notched.topPadding, 'the inset is padding, not extra box').toBe(47)
    expect(notched.bottom, 'tab bar = 56 + 34').toBe(90)
    expect(notched.bottomPadding).toBe(34)
    // The bars still bracket the pane: content ends where the tab bar starts,
    // and the tab bar still ends flush with the viewport bottom.
    expect(notched.mainBottom).toBeCloseTo(notched.tabBarTop, 1)
    expect(notched.tabBarBottom).toBeCloseTo(notched.viewportHeight, 1)
    // The tab itself stays a ≥44 px control inside the reduced safe box.
    expect(notched.tabHeight).toBeGreaterThanOrEqual(44)
    await expectNoHorizontalOverflow(page, 'safe-area insets applied')
  })
})

/* ----------------------------------------------------------------- screens */

test.describe('mobile frames @shots', () => {
  test('captures 390 light/dark, 360 light and the pet-switched frame', async ({ page }) => {
    await seedMobileHousehold(page)

    async function shot(name: string): Promise<void> {
      await page.waitForTimeout(250)
      await page.screenshot({ path: path.join(SHOTS_DIR, name), animations: 'disabled' })
    }

    // 390 light — the household Vaccinations page in the mobile frame.
    await openMobile(page, '/vaccinations', PHONE)
    await expect(vaccinationsReady(page)).toBeVisible()
    await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
    await shot('t24-mobile-390-light.png')

    // 390 dark — the same route, the approved dark palette.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'dark')
    })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(vaccinationsReady(page)).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/dark/u)
    await shot('t24-mobile-390-dark.png')

    // 360 light — the narrow floor.
    await page.evaluate(() => {
      window.localStorage.setItem('pet-health.theme.v1', 'light')
    })
    await page.emulateMedia({ colorScheme: 'light' })
    await openMobile(page, '/vaccinations', SMALL_PHONE)
    await page.reload()
    await expect(vaccinationsReady(page)).toBeVisible()
    await expect(page.locator('html')).not.toHaveClass(/dark/u)
    await shot('t24-mobile-360-light.png')

    // 390 light, scope dropdown open — Household + every pet with its dot.
    await openMobile(page, '/vaccinations', PHONE)
    await page.getByTestId('mobile-scope-trigger').click()
    await expect(page.getByTestId('mobile-scope-menu')).toBeVisible()
    await shot('t24-mobile-scope-menu-390-light.png')

    // 390 light after switching to a pet: the section is kept and scoped.
    await page.getByTestId(`mobile-scope-${BELLA.id}`).click()
    await expectPath(page, `/pets/${BELLA.id}/vaccinations`)
    await expect(page.getByTestId('mobile-scope-label')).toHaveText('Bella')
    await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
    await shot('t24-mobile-pet-scope-390-light.png')
  })
})

/*
 * t29 regression (shared calendar): the month arrows must take real pointer
 * input on both surfaces. The absolutely-positioned nav used to lose the hit
 * test to the in-flow month panel/caption, so the arrows were mouse-dead on
 * Home and on `/appointments?view=calendar` while the keyboard still worked.
 * The nav now owns a stacking context (`z-10`) and the chevrons are
 * pointer-transparent; keep this test next to the mobile pointer checks.
 */

const CALENDAR_NEXT = 'Go to the Next Month'
const CALENDAR_PREV = 'Go to the Previous Month'
const CALENDAR_HOME_ROOT = '[data-testid="home-calendar"] [data-testid="appointments-calendar"]'
const CALENDAR_APPTS_ROOT = '[data-testid="appointments-calendar"]'

/** The month key `offset` months from today, as both calendars store it. */
function calendarMonthKey(offset: number): string {
  const today = new Date()
  const month = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-01`
}

interface CalendarArrowFacts {
  month: string | null
  nextHit: string | null
  prevHit: string | null
  nextRect: { x: number; y: number; width: number; height: number }
  prevRect: { x: number; y: number; width: number; height: number }
  navRect: { x: number; y: number; width: number; height: number }
  captionRect: { x: number; y: number; width: number; height: number }
  captionOffset: number
}

async function readCalendarArrows(page: Page, rootSelector: string): Promise<CalendarArrowFacts> {
  return page.evaluate((selector) => {
    const root = document.querySelector<HTMLElement>(selector)
    if (root === null) {
      throw new Error(`calendar root not found: ${selector}`)
    }
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('button')]
    const next = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Go to the Next Month',
    )
    const prev = buttons.find(
      (button) => button.getAttribute('aria-label') === 'Go to the Previous Month',
    )
    const nav = next?.parentElement ?? null
    const caption = [...root.querySelectorAll<HTMLElement>('div')].find(
      (element) =>
        element.className.includes('items-center') &&
        element.className.includes('justify-center') &&
        element.className.includes('font-semibold'),
    )
    const rect = (element: Element | null | undefined) => {
      const box = element?.getBoundingClientRect()
      return { x: box?.x ?? 0, y: box?.y ?? 0, width: box?.width ?? 0, height: box?.height ?? 0 }
    }
    const hit = (element: Element | null | undefined): string | null => {
      if (element === null || element === undefined) {
        return null
      }
      const box = element.getBoundingClientRect()
      const target = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      return target?.closest('button')?.getAttribute('aria-label') ?? null
    }
    const calendarRect = root.getBoundingClientRect()
    const captionBox = caption?.getBoundingClientRect()
    return {
      month: root.getAttribute('data-month'),
      nextHit: hit(next),
      prevHit: hit(prev),
      nextRect: rect(next),
      prevRect: rect(prev),
      navRect: rect(nav),
      captionRect: rect(caption),
      captionOffset:
        captionBox === undefined
          ? Number.NaN
          : captionBox.x + captionBox.width / 2 - (calendarRect.x + calendarRect.width / 2),
    }
  }, rootSelector)
}

/** Real mouse click at the arrow's centre (not a locator click). */
async function clickCalendarArrow(
  page: Page,
  arrow: 'next' | 'prev',
  rootSelector: string,
): Promise<void> {
  const point = await page.evaluate(
    ({ selector, label }) => {
      const root = document.querySelector<HTMLElement>(selector)
      const button = [...(root?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find(
        (candidate) => candidate.getAttribute('aria-label') === label,
      )
      const box = button?.getBoundingClientRect()
      return {
        x: (box?.x ?? 0) + (box?.width ?? 0) / 2,
        y: (box?.y ?? 0) + (box?.height ?? 0) / 2,
      }
    },
    { selector: rootSelector, label: arrow === 'next' ? CALENDAR_NEXT : CALENDAR_PREV },
  )
  await page.mouse.click(point.x, point.y)
}

test('calendar month arrows take real pointer input on Home and Appointments', async ({ page }) => {
  await seedHousehold(page, { pets: [BELLA] })
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, '/')
  await expect(page.getByTestId('home-calendar').getByTestId('appointments-calendar')).toBeVisible()

  const start = calendarMonthKey(0)
  const next = calendarMonthKey(1)
  const previous = calendarMonthKey(-1)

  // Home (compact calendar inside the 280 px row).
  const home = await readCalendarArrows(page, CALENDAR_HOME_ROOT)
  expect(home.month).toBe(start)
  expect(home.nextHit, 'Home next arrow is hit-testable').toBe(CALENDAR_NEXT)
  expect(home.prevHit, 'Home previous arrow is hit-testable').toBe(CALENDAR_PREV)
  // Geometry is unchanged from the pre-fix measurement (compact: 28 px arrows,
  // 28 px nav, caption still visually centred).
  expect(home.prevRect).toMatchObject({ x: 1048.4375, y: 367, width: 28, height: 28 })
  expect(home.nextRect).toMatchObject({ x: 1371, y: 367, width: 28, height: 28 })
  expect(home.navRect.height).toBe(28)
  expect(Math.abs(home.captionOffset)).toBeLessThanOrEqual(0.5)

  await clickCalendarArrow(page, 'next', CALENDAR_HOME_ROOT)
  await expect(
    page.getByTestId('home-calendar').getByTestId('appointments-calendar'),
  ).toHaveAttribute('data-month', next)
  await clickCalendarArrow(page, 'prev', CALENDAR_HOME_ROOT)
  await expect(
    page.getByTestId('home-calendar').getByTestId('appointments-calendar'),
  ).toHaveAttribute('data-month', start)
  await clickCalendarArrow(page, 'prev', CALENDAR_HOME_ROOT)
  await expect(
    page.getByTestId('home-calendar').getByTestId('appointments-calendar'),
  ).toHaveAttribute('data-month', previous)
  // Return to the current month for the still frame, then prove the keyboard.
  await clickCalendarArrow(page, 'next', CALENDAR_HOME_ROOT)
  await expect(
    page.getByTestId('home-calendar').getByTestId('appointments-calendar'),
  ).toHaveAttribute('data-month', start)

  await page.screenshot({
    path: path.join(SHOTS_DIR, 't29-home-calendar-arrows-1440.png'),
    animations: 'disabled',
  })

  await page.locator(CALENDAR_HOME_ROOT).getByRole('button', { name: CALENDAR_NEXT }).focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByTestId('home-calendar').getByTestId('appointments-calendar'),
  ).toHaveAttribute('data-month', next)
  await page.locator(CALENDAR_HOME_ROOT).getByRole('button', { name: CALENDAR_PREV }).focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByTestId('home-calendar').getByTestId('appointments-calendar'),
  ).toHaveAttribute('data-month', start)

  // /appointments?view=calendar — the same shared component, default density.
  await openApp(page, '/appointments?view=calendar')
  await expect(page.getByTestId('appointments-calendar')).toBeVisible()
  const appointments = await readCalendarArrows(page, CALENDAR_APPTS_ROOT)
  expect(appointments.month).toBe(start)
  expect(appointments.nextHit, 'Appointments next arrow is hit-testable').toBe(CALENDAR_NEXT)
  expect(appointments.prevHit, 'Appointments previous arrow is hit-testable').toBe(CALENDAR_PREV)
  expect(appointments.prevRect).toMatchObject({ x: 317, y: 251, width: 32, height: 32 })
  expect(appointments.nextRect).toMatchObject({ x: 559, y: 251, width: 32, height: 32 })
  expect(appointments.navRect.height).toBe(36)
  expect(Math.abs(appointments.captionOffset)).toBeLessThanOrEqual(0.5)

  await clickCalendarArrow(page, 'next', CALENDAR_APPTS_ROOT)
  await expect(page.getByTestId('appointments-calendar')).toHaveAttribute('data-month', next)
  await page.screenshot({
    path: path.join(SHOTS_DIR, 't29-appointments-calendar-arrows-1440.png'),
    animations: 'disabled',
  })
  await clickCalendarArrow(page, 'prev', CALENDAR_APPTS_ROOT)
  await expect(page.getByTestId('appointments-calendar')).toHaveAttribute('data-month', start)

  await page.locator(CALENDAR_APPTS_ROOT).getByRole('button', { name: CALENDAR_NEXT }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('appointments-calendar')).toHaveAttribute('data-month', next)
  await page.locator(CALENDAR_APPTS_ROOT).getByRole('button', { name: CALENDAR_PREV }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('appointments-calendar')).toHaveAttribute('data-month', start)

  // Narrow layout: the same component at 1024 keeps its pointer behaviour and
  // caption centring.
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.getByTestId('appointments-calendar')).toBeVisible()
  const narrow = await readCalendarArrows(page, CALENDAR_APPTS_ROOT)
  expect(narrow.nextHit).toBe(CALENDAR_NEXT)
  expect(narrow.prevHit).toBe(CALENDAR_PREV)
  expect(narrow.navRect.height).toBe(36)
  expect(Math.abs(narrow.captionOffset)).toBeLessThanOrEqual(0.5)
  await clickCalendarArrow(page, 'next', CALENDAR_APPTS_ROOT)
  await expect(page.getByTestId('appointments-calendar')).toHaveAttribute('data-month', next)
  await page.screenshot({
    path: path.join(SHOTS_DIR, 't29-appointments-calendar-1024.png'),
    animations: 'disabled',
  })
  await clickCalendarArrow(page, 'prev', CALENDAR_APPTS_ROOT)
  await expect(page.getByTestId('appointments-calendar')).toHaveAttribute('data-month', start)

  writeFileSync(
    path.join(SHOTS_DIR, 't29-calendar-arrows-measure.json'),
    `${JSON.stringify(
      {
        task: 't29-calendar-arrow-hit-testing',
        rule: 'The calendar month arrows must take pointer input on both surfaces; the nav gets its own stacking context (z-10) and the chevrons are pointer-transparent. Geometry unchanged.',
        renderedAt: new Date().toISOString(),
        viewport: 1440,
        before: {
          homeNextHit: 'caption div (flex h-7 items-center justify-center font-semibold)',
          homePrevHit: 'caption div (flex h-7 items-center justify-center font-semibold)',
          appointmentsNextHit: 'month panel (div.relative w-full)',
          appointmentsPrevHit: 'month panel (div.relative w-full)',
          monthAfterPointerClick: start,
          compactArrowSize: 28,
          defaultArrowSize: 32,
        },
        after: {
          month: start,
          nextMonth: next,
          previousMonth: previous,
          home: {
            arrowSize: home.prevRect.width,
            navHeight: home.navRect.height,
            nextRect: home.nextRect,
            prevRect: home.prevRect,
            nextHit: home.nextHit,
            prevHit: home.prevHit,
            captionOffsetPx: home.captionOffset,
          },
          appointments: {
            arrowSize: appointments.prevRect.width,
            navHeight: appointments.navRect.height,
            nextRect: appointments.nextRect,
            prevRect: appointments.prevRect,
            nextHit: appointments.nextHit,
            prevHit: appointments.prevHit,
            captionOffsetPx: appointments.captionOffset,
          },
          narrow1024: {
            navHeight: narrow.navRect.height,
            nextHit: narrow.nextHit,
            prevHit: narrow.prevHit,
            captionOffsetPx: narrow.captionOffset,
          },
        },
      },
      null,
      2,
    )}\n`,
  )
})
