/**
 * TEMPORARY verification harness for task t10 (round-2 re-verification of the
 * repaired PetLog shell). Run once, then archived under docs/build/evidence/.
 *
 * It drives the product by hand: the four t6 findings, the owner's three
 * changes, the scope rule, both themes, the toggle and its fallbacks, the icon
 * sheet/derivation, copy and contrast. Screenshots and JSON evidence land in
 * docs/build/.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { localDateISO, openApp, writeStore } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const PUBLIC = path.resolve(process.cwd(), 'public')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

const DEMO = {
  bella: 'demo-pet-bella',
  miso: 'demo-pet-miso',
} as const

const ATTENTION_URL = /^\/pets\/[^/]+\/vaccinations\?status=(overdue|due_soon)$/
const NEXT_VISIT_URL = /^\/pets\/[^/]+\/appointments\?status=upcoming&day=\d{4}-\d{2}-\d{2}$/

/** Compile-time widening: Chromium's Document.getAnimations takes `subtree`. */
type AnimationsDocument = Document & {
  getAnimations: (options?: { subtree?: boolean }) => Animation[]
}

async function shot(
  page: Page,
  name: string,
  animations: 'allow' | 'disabled' = 'disabled',
): Promise<void> {
  await page.mouse.move(720, 560)
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(SHOTS, name), animations })
}

/** Seeds the real demo household through the first-run shortcut. */
async function seedDemo(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByTestId('first-run')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('first-run-sample').click()
  await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('sidebar-pets')).toBeVisible()
  await expect(page.locator('[data-testid^="sidebar-pet-"]')).toHaveCount(6)
  await expect(page.locator('[data-testid^="toast-"]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
}

/** A named owner with no pets: the shell renders with an empty pets sidebar. */
async function seedOwnerOnly(page: Page): Promise<void> {
  const now = new Date().toISOString()
  await page.goto('/profile')
  await expect(page.getByTestId('app-shell').or(page.getByTestId('first-run'))).toBeVisible()
  await writeStore(page, 'owner', [
    {
      id: 'owner',
      name: 'Daniel Ludwig',
      email: 'daniel.ludwig@example.com',
      phone: '0917 555 0134',
      createdAt: now,
      updatedAt: now,
    },
  ])
  await page.reload()
  await expect(page.getByTestId('app-shell')).toBeVisible()
  await expect(page.getByTestId('sidebar-pets-empty')).toBeVisible()
  await page.getByTestId('topnav-home').click()
  await expect(page.getByTestId('page-title')).toHaveText('Home')
  await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
}

function recordViewTransitions(): void {
  const scoped = window as unknown as { __t10VtCalls: number; __t10NoReload: string }
  scoped.__t10VtCalls = 0
  const original = Document.prototype.startViewTransition
  if (typeof original === 'function') {
    Document.prototype.startViewTransition = function patched(
      this: Document,
      callback: () => void,
    ): unknown {
      scoped.__t10VtCalls += 1
      return original.call(this, callback)
    } as typeof Document.prototype.startViewTransition
  }
}

const CONTRAST_HELPER = `(() => {
  function parseColor(value) {
    const match = /rgba?\\(([^)]+)\\)/.exec(value)
    if (match === null) return { r: 0, g: 0, b: 0, a: 0 }
    const parts = (match[1] ?? '').split(/[ ,\\/]+/).filter(Boolean).map(Number)
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 }
  }
  function over(top, bottom) {
    const a = top.a
    return {
      r: top.r * a + bottom.r * (1 - a),
      g: top.g * a + bottom.g * (1 - a),
      b: top.b * a + bottom.b * (1 - a),
      a: 1,
    }
  }
  function effectiveBackground(element) {
    const layers = []
    let node = element
    while (node !== null && node.nodeType === 1) {
      const colour = parseColor(getComputedStyle(node).backgroundColor)
      if (colour.a > 0.001) layers.push(colour)
      node = node.parentElement
    }
    let base = { r: 255, g: 255, b: 255, a: 1 }
    for (let index = layers.length - 1; index >= 0; index -= 1) base = over(layers[index], base)
    return base
  }
  function luminance(colour) {
    const channel = (value) => {
      const s = value / 255
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * channel(colour.r) + 0.7152 * channel(colour.g) + 0.0722 * channel(colour.b)
  }
  function ratio(fg, bg) {
    const a = luminance(fg)
    const b = luminance(bg)
    const hi = Math.max(a, b)
    const lo = Math.min(a, b)
    return (hi + 0.05) / (lo + 0.05)
  }
  window.__t10measure = (query) => {
    const element = document.querySelector(query)
    if (element === null) return null
    const style = getComputedStyle(element)
    const bg = effectiveBackground(element)
    return {
      selector: query,
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      text: (element.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 70),
      colour: style.color,
      background:
        'rgb(' + Math.round(bg.r) + ', ' + Math.round(bg.g) + ', ' + Math.round(bg.b) + ')',
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      ratio: Number(ratio(parseColor(style.color), bg).toFixed(2)),
    }
  }
})()`

interface ContrastSample {
  selector: string
  theme: string
  text: string
  colour: string
  background: string
  fontSize: string
  fontWeight: string
  ratio: number
}

async function measureContrast(page: Page) {
  await page.evaluate(CONTRAST_HELPER)
  return page.evaluate(() => {
    const measure = (window as unknown as { __t10measure: (q: string) => unknown }).__t10measure
    const samples = [
      measure('[data-testid="page-title"]'),
      measure('[data-testid="vaccinations-table"] td'),
      measure('[data-testid="vaccinations-count"]'),
      measure('[data-testid="app-sidebar"] p'),
      measure('[data-testid="due-chip-overdue"]'),
      measure('[data-testid="due-chip-due_soon"]'),
      measure('[data-testid="due-chip-up_to_date"]'),
    ]
    return samples.filter((sample) => sample !== null) as ContrastSample[]
  })
}

function measureAddPlacement() {
  const add = document.querySelector<HTMLElement>('[data-testid="sidebar-add-pet"]')
  const rows = [...document.querySelectorAll<HTMLElement>('a[data-testid^="sidebar-pet-"]')]
  if (add === null) return null
  let scroller: HTMLElement | null = add.parentElement
  while (scroller !== null) {
    const overflowY = getComputedStyle(scroller).overflowY
    if (overflowY === 'auto' || overflowY === 'scroll') break
    scroller = scroller.parentElement
  }
  if (scroller === null) return null
  const addRect = add.getBoundingClientRect()
  const scrollerRect = scroller.getBoundingClientRect()
  const last = rows.length === 0 ? null : (rows[rows.length - 1] ?? null)
  const lastRect = last === null ? null : last.getBoundingClientRect()
  return {
    rowCount: rows.length,
    addInsideScroller: scroller.contains(add),
    addBelowLast: lastRect === null ? null : addRect.top >= lastRect.bottom - 1,
    addVisible: addRect.top < scrollerRect.bottom && addRect.bottom > scrollerRect.top,
    addTop: Math.round(addRect.top),
    lastBottom: lastRect === null ? null : Math.round(lastRect.bottom),
    scrollerTop: Math.round(scrollerRect.top),
    scrollerBottom: Math.round(scrollerRect.bottom),
    scrollTop: Math.round(scroller.scrollTop),
    scrollHeight: Math.round(scroller.scrollHeight),
    clientHeight: Math.round(scroller.clientHeight),
  }
}

/* ------------------------------------------------------------------- light */

test.describe('@t10 light shell', () => {
  test('1440: brand, add-pet placement, no second pet scope, scope rule, routes, copy, contrast', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    // Owner revision: mark + wordmark in the expanded brand row; no duplicate
    // wordmark in the top nav; top nav is the five sections.
    const sidebar = page.getByTestId('app-sidebar')
    await expect(sidebar.getByTestId('sidebar-brand').getByTestId('petlog-mark')).toBeVisible()
    await expect(sidebar.getByTestId('sidebar-brand').getByTestId('petlog-wordmark')).toBeVisible()
    await expect(page.getByTestId('app-header').getByTestId('petlog-wordmark')).toHaveCount(0)
    await expect(page.getByTestId('app-header').getByTestId('petlog-mark')).toHaveCount(0)
    const navLabels = (
      await page.locator('[data-testid="topnav"] a > span.truncate').allTextContents()
    ).map((label) => label.trim())
    expect(navLabels).toEqual(['Home', 'Appointments', 'Vaccinations', 'Health Records', 'Journal'])

    // The mark paints the shipped 192 px export as a same-origin CSS background.
    const markBackground = await sidebar
      .getByTestId('petlog-mark')
      .evaluate((element) => getComputedStyle(element).backgroundImage)
    expect(markBackground).toContain('icon-192.png')

    // Owner revision: Add pet sits under the last row, inside the scroll list.
    const placement = await page.evaluate(measureAddPlacement)
    expect(placement, 'sidebar add placement measured').not.toBeNull()
    expect(placement?.addInsideScroller).toBe(true)
    expect(placement?.addBelowLast).toBe(true)
    expect(placement?.addVisible).toBe(true)
    expect(placement?.rowCount).toBe(6)
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-placement-short.json'),
      `${JSON.stringify(placement, null, 2)}\n`,
    )
    await shot(page, 'petlog-light-home-1440.png')

    // No second pet scope: no household section or /pets offers a pet filter.
    const householdRoutes: [string, string][] = [
      ['/appointments', 'Appointments'],
      ['/vaccinations', 'Vaccinations'],
      ['/records', 'Health Records'],
      ['/journal', 'Journal'],
      ['/pets', 'All pets'],
    ]
    for (const [route, title] of householdRoutes) {
      await page.goto(route)
      await expect(page.getByTestId('app-shell')).toBeVisible()
      await expect(page.getByTestId('page-title')).toHaveText(title)
      await expect(page.locator('[data-testid$="-filter-pet"]')).toHaveCount(0)
      const petControls = await page.evaluate(() => {
        const matches: string[] = []
        for (const element of document.querySelectorAll('select, [role="combobox"]')) {
          // Create-form fields (the journal editor, a booking/vaccination
          // dialog) carry a "Pet" label too — they are not household filters.
          if (
            element.closest(
              '[data-testid="journal-editor"], [data-testid="pet-form"], [role="dialog"]',
            ) !== null
          ) {
            continue
          }
          const id = element.getAttribute('id')
          const labelElement = id === null ? null : document.querySelector(`label[for="${id}"]`)
          const accessible = (
            element.getAttribute('aria-label') ??
            labelElement?.textContent ??
            ''
          )
            .trim()
            .toLowerCase()
          if (accessible === 'pet') matches.push(element.outerHTML.slice(0, 120))
        }
        return matches
      })
      expect(petControls, `${route}: no pet filter control`).toEqual([])
    }

    // A legacy ?pet= is ignored: the household list stays household-wide.
    await page.goto('/appointments?pet=demo-pet-bella')
    await expect(page.getByTestId('appointments-count')).toHaveText('6 visits')
    await expect(page.locator('[data-testid$="-filter-pet"]')).toHaveCount(0)
    await expect(page.getByTestId('page-title')).toHaveText('Appointments')

    // A Home attention row opens the pet-scoped section by path.
    await page.goto('/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    const attention = page.locator('[data-testid^="attention-row-"]').first()
    await expect(attention).toBeVisible()
    const attentionText = (await attention.textContent())?.trim() ?? ''
    await attention.click()
    await expect(page).toHaveURL((url) => ATTENTION_URL.test(`${url.pathname}${url.search}`))
    await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
    await expect(page.getByTestId('page-section')).toHaveText('Vaccinations')
    const status = new URL(page.url()).searchParams.get('status')
    await expect(page.getByTestId('vaccinations-filter-status')).toHaveValue(status ?? '')
    const scopedPetTitle = (await page.getByTestId('page-title').textContent())?.trim() ?? ''
    expect(attentionText).toContain(scopedPetTitle)
    await shot(page, 'petlog-light-scoped-vaccinations-1440.png')

    // A Home next-visit row opens that pet's scoped appointments.
    await page.goto('/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    const nextVisit = page.locator('[data-testid^="next-visit-row-"]').first()
    await expect(nextVisit).toBeVisible()
    await nextVisit.click()
    await expect(page).toHaveURL((url) => NEXT_VISIT_URL.test(`${url.pathname}${url.search}`))
    await expect(page.getByTestId('pet-section-appointments')).toBeVisible()
    await expect(page.getByTestId('page-section')).toHaveText('Appointments')

    // Home / logo clears the scope.
    await page.getByTestId('sidebar-brand').click()
    await expect(page).toHaveURL((url) => url.pathname === '/')
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('[data-testid^="sidebar-pet-"][data-active="true"]')).toHaveCount(0)

    // Reload keeps the scoped route.
    await page.goto(`/pets/${DEMO.bella}/appointments`)
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('page-section')).toHaveText('Appointments')
    await expect(page).toHaveURL((url) => url.pathname === `/pets/${DEMO.bella}/appointments`)
    await shot(page, 'petlog-light-scoped-appointments-1440.png')

    // A pasted deep link keeps the pet scope.
    await page.goto(`/pets/${DEMO.miso}/journal`)
    await expect(page.getByTestId('pet-section-journal')).toBeVisible()
    await expect(page.getByTestId('page-title')).toHaveText('Miso')
    await expect(page.getByTestId('page-section')).toHaveText('Journal')
    await expect(page).toHaveURL((url) => url.pathname === `/pets/${DEMO.miso}/journal`)

    // Every real route renders in the shell (no 404).
    const routes: [string, string][] = [
      ['/', 'Home'],
      ['/appointments', 'Appointments'],
      ['/vaccinations', 'Vaccinations'],
      ['/records', 'Health Records'],
      ['/journal', 'Journal'],
      ['/pets', 'All pets'],
      ['/profile', 'Profile'],
      [`/pets/${DEMO.bella}`, 'Bella'],
      [`/pets/${DEMO.bella}/appointments`, 'Bella'],
      [`/pets/${DEMO.bella}/vaccinations`, 'Bella'],
      [`/pets/${DEMO.bella}/records`, 'Bella'],
      [`/pets/${DEMO.bella}/journal`, 'Bella'],
    ]
    for (const [route, title] of routes) {
      await page.goto(route)
      await expect(page.getByTestId('app-shell')).toBeVisible()
      await expect(page.getByTestId('not-found')).toHaveCount(0)
      await expect(page.getByTestId('page-title')).toHaveText(title)
    }

    // Copy: the 404 has no "dashboard" and no stale demo couple.
    await page.goto('/settings')
    await expect(page.getByTestId('not-found')).toBeVisible()
    await expect(page.getByTestId('page-title')).toHaveText('Page not found')
    const notFoundText = (await page.getByTestId('not-found').textContent()) ?? ''
    expect(notFoundText.toLowerCase()).not.toContain('dashboard')
    expect(notFoundText).not.toContain('Bella and Miso')
    await shot(page, 'petlog-light-404-1440.png')

    // Copy: Profile carries the six-pet demo copy, no "two pets".
    await page.goto('/profile')
    await expect(page.getByTestId('profile-data')).toBeVisible()
    const profileText = (await page.getByTestId('profile-data').textContent()) ?? ''
    expect(profileText.toLowerCase()).toContain('six pets')
    expect(profileText.toLowerCase()).not.toContain('two pets')
    expect(profileText).not.toContain('Bella and Miso')

    // Contrast spot-check on the real surfaces.
    await page.goto('/vaccinations')
    await expect(page.getByTestId('vaccinations-table')).toBeVisible()
    const lightContrast = await measureContrast(page)
    expect(lightContrast).toHaveLength(7)
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-contrast-light.json'),
      `${JSON.stringify(lightContrast, null, 2)}\n`,
    )
    expect(lightContrast.filter((sample) => sample.ratio < 4.5)).toEqual([])
  })

  test('creating a pet from /pets?new=1 and from the sidebar selects its overview', async ({
    page,
  }) => {
    await seedHousehold(page, {
      pets: [{ id: 'e2e-pet-base', name: 'Base', weightKg: 6 }],
    })

    await openApp(page, '/pets?new=1')
    const form = page.getByTestId('pet-form')
    await expect(form).toBeVisible()
    await form.getByLabel('Name').fill('FromQuery')
    await form.getByLabel('Species').selectOption('Dog')
    await form.getByLabel('Date of birth').fill(localDateISO(-400))
    await form.getByLabel('Weight (kg)').fill('9.5')
    await form.getByTestId('pet-form-submit').click()
    await expect(page.getByTestId('pet-form')).toHaveCount(0)
    await expect(page).toHaveURL((url) => /^\/pets\/[^/]+$/.test(url.pathname))
    await expect(page.getByTestId('page-title')).toHaveText('FromQuery')
    await expect(page.getByTestId('pet-detail')).toBeVisible()
    const queryUrl = new URL(page.url())

    await page.getByTestId('sidebar-add-pet').click()
    const sidebarForm = page.getByTestId('pet-form')
    await expect(sidebarForm).toBeVisible()
    await sidebarForm.getByLabel('Name').fill('FromSidebar')
    await sidebarForm.getByLabel('Species').selectOption('Cat')
    await sidebarForm.getByLabel('Date of birth').fill(localDateISO(-300))
    await sidebarForm.getByLabel('Weight (kg)').fill('4.2')
    await sidebarForm.getByTestId('pet-form-submit').click()
    await expect(page.getByTestId('pet-form')).toHaveCount(0)
    await expect(page).toHaveURL((url) => /^\/pets\/[^/]+$/.test(url.pathname))
    await expect(page.getByTestId('page-title')).toHaveText('FromSidebar')
    await expect(page.getByTestId('pet-detail')).toBeVisible()
    const sidebarUrl = new URL(page.url())
    expect(sidebarUrl.pathname).not.toBe(queryUrl.pathname)
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-new-pet.json'),
      `${JSON.stringify({ queryCreate: queryUrl.pathname, sidebarCreate: sidebarUrl.pathname }, null, 2)}\n`,
    )
  })

  test('long list: Add pet scrolls under the last row; 1024/900 rail shows the mark only', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const pets: SeedPet[] = Array.from({ length: 18 }, (_, index) => ({
      id: `e2e-pet-long-${index + 1}`,
      name: `Pet ${String(index + 1).padStart(2, '0')}`,
      weightKg: 5 + index,
    }))
    await seedHousehold(page, { pets })
    await page.goto('/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    await expect(page.getByTestId('sidebar-pets')).toBeVisible()
    await expect(page.getByTestId('sidebar-pet-filter')).toBeVisible()
    await expect(page.locator('a[data-testid^="sidebar-pet-"]')).toHaveCount(18)

    const top = await page.evaluate(measureAddPlacement)
    expect(top).not.toBeNull()
    expect(top?.addInsideScroller).toBe(true)
    expect(top?.addBelowLast).toBe(true)
    expect(top?.rowCount).toBe(18)
    const overflow = (top?.scrollHeight ?? 0) - (top?.clientHeight ?? 0)
    expect(overflow, 'the long list scrolls').toBeGreaterThan(0)
    expect(top?.addVisible, 'add pet is below the fold with 18 pets').toBe(false)
    await shot(page, 'petlog-light-long-list-top-1440.png')

    await page.evaluate(() => {
      const add = document.querySelector<HTMLElement>('[data-testid="sidebar-add-pet"]')
      let scroller = add?.parentElement ?? null
      while (scroller !== null) {
        const overflowY = getComputedStyle(scroller).overflowY
        if (overflowY === 'auto' || overflowY === 'scroll') break
        scroller = scroller.parentElement
      }
      if (scroller !== null) scroller.scrollTop = scroller.scrollHeight
    })
    await expect(page.getByTestId('sidebar-add-pet')).toBeVisible()
    const bottom = await page.evaluate(measureAddPlacement)
    expect(bottom?.addVisible).toBe(true)
    expect(bottom?.addBelowLast).toBe(true)
    expect(bottom?.addInsideScroller).toBe(true)
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-placement-long.json'),
      `${JSON.stringify({ top, bottom, overflow }, null, 2)}\n`,
    )
    await shot(page, 'petlog-light-long-list-bottom-1440.png')

    // Reachable from the scrolled position.
    await page.getByTestId('sidebar-add-pet').click()
    await expect(page.getByTestId('pet-form')).toBeVisible()
    await page.getByTestId('pet-form-cancel').click()
    await expect(page.getByTestId('pet-form')).toHaveCount(0)

    // 1024: expanded by default; the user collapse turns the brand mark-only.
    await page.setViewportSize({ width: 1024, height: 768 })
    const sidebar = page.getByTestId('app-sidebar')
    await expect(sidebar).toHaveAttribute('data-state', 'expanded')
    await expect(sidebar.getByTestId('petlog-wordmark')).toBeVisible()
    await page.getByTestId('sidebar-toggle').click()
    await expect(sidebar).toHaveAttribute('data-state', 'collapsed')
    await expect(sidebar.getByTestId('petlog-wordmark')).toHaveCount(0)
    await expect(sidebar.getByTestId('petlog-mark')).toBeVisible()
    await page.evaluate(() => {
      const add = document.querySelector<HTMLElement>('[data-testid="sidebar-add-pet"]')
      let scroller = add?.parentElement ?? null
      while (scroller !== null) {
        const overflowY = getComputedStyle(scroller).overflowY
        if (overflowY === 'auto' || overflowY === 'scroll') break
        scroller = scroller.parentElement
      }
      if (scroller !== null) scroller.scrollTop = 0
    })
    await shot(page, 'petlog-light-rail-1024.png')
    await page.getByTestId('sidebar-brand').screenshot({
      path: path.join(SHOTS, 'petlog-light-brand-rail.png'),
    })

    // 900: forced rail — mark only, no toggle.
    await page.setViewportSize({ width: 900, height: 800 })
    await expect(sidebar).toHaveAttribute('data-state', 'collapsed')
    await expect(sidebar.getByTestId('petlog-wordmark')).toHaveCount(0)
    await expect(sidebar.getByTestId('petlog-mark')).toBeVisible()
    await expect(page.getByTestId('sidebar-toggle')).toHaveCount(0)
    await shot(page, 'petlog-light-rail-900.png')
  })

  test('empty household: the add action is still reachable', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedOwnerOnly(page)
    await expect(page.getByTestId('sidebar-pets-empty')).toHaveText(/No pets yet/)
    await expect(page.getByTestId('sidebar-add-pet')).toBeVisible()
    const placement = await page.evaluate(measureAddPlacement)
    expect(placement?.addInsideScroller).toBe(true)
    expect(placement?.addVisible).toBe(true)
    await shot(page, 'petlog-light-sidebar-empty-1440.png')
    await page.getByTestId('sidebar-add-pet').click()
    await expect(page.getByTestId('pet-form')).toBeVisible()
    await page.getByTestId('pet-form-cancel').click()
    await expect(page.getByTestId('pet-form')).toHaveCount(0)
  })
})

/* -------------------------------------------------------------------- dark */

test.describe('@t10 dark shell + toggle', () => {
  test('tri-state cycle, reveal, persistence, dark 1440 + dark rails, contrast', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(recordViewTransitions)
    await seedDemo(page)
    await page.evaluate(() => {
      ;(window as unknown as { __t10NoReload: string }).__t10NoReload = 'kept'
    })

    const toggle = page.getByTestId('header-theme-toggle')
    await expect(toggle).toHaveAccessibleName('Switch to light theme')
    await expect(toggle).not.toHaveAttribute('aria-pressed')
    const box = await toggle.boundingBox()
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(36)

    // system (light) → light preference: still light.
    await toggle.click()
    await expect(toggle).toHaveAccessibleName('Switch to dark theme')
    await expect(page.locator('html')).not.toHaveClass(/dark/)

    // light preference → dark preference: the animated flip.
    await toggle.click()
    await expect(toggle).toHaveAccessibleName('Switch to system theme')
    await expect(page.locator('html')).toHaveClass(/dark/, { timeout: 2_000 })
    const during = await page.evaluate(() => {
      const scoped = window as unknown as { __t10VtCalls: number; __t10NoReload: string }
      const root = document.documentElement
      const doc = document as AnimationsDocument
      return {
        calls: scoped.__t10VtCalls,
        marker: scoped.__t10NoReload,
        duration: root.style.getPropertyValue('--theme-toggle-duration'),
        radius: root.style.getPropertyValue('--theme-toggle-r'),
        dark: root.classList.contains('dark'),
        preference: root.dataset.themePreference,
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        circleAnimations: doc
          .getAnimations({ subtree: true })
          .filter(
            (animation) =>
              (animation as unknown as { animationName?: string }).animationName === 'theme-circle',
          ).length,
        clipPathAnimations: doc
          .getAnimations({ subtree: true })
          .filter(
            (animation) =>
              (animation as unknown as { animationName?: string }).animationName === 'theme-circle',
          )
          .flatMap((animation) => {
            try {
              const effect = animation.effect as KeyframeEffect | null
              return effect?.getKeyframes().flatMap((frame) => Object.keys(frame)) ?? []
            } catch {
              return []
            }
          })
          .filter((property) => /^clip-?path$/i.test(property) === true).length,
      }
    })
    expect(during.calls, 'two toggle clicks → two view transitions').toBe(2)
    expect(during.duration).toBe('400ms')
    expect(during.radius).toMatch(/px$/)
    expect(during.marker, 'no reload happened').toBe('kept')
    expect(during.dark).toBe(true)
    expect(during.preference).toBe('dark')
    expect(during.bodyBackground).toBe('rgb(20, 23, 26)')
    expect(during.circleAnimations, 'theme-circle reveal animation is running').toBeGreaterThanOrEqual(1)
    expect(during.clipPathAnimations, 'theme-circle animates clip-path').toBeGreaterThanOrEqual(1)
    await page.waitForTimeout(120)
    await page.screenshot({ path: path.join(SHOTS, 'petlog-toggle-reveal-mid-1440.png') })
    await page.waitForTimeout(600)

    expect(await page.evaluate(() => localStorage.getItem('pet-health.theme.v1'))).toBe('dark')
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await expect(page.getByTestId('header-theme-toggle')).toHaveAccessibleName(
      'Switch to system theme',
    )
    await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
    await shot(page, 'petlog-dark-home-1440.png')

    // Dark contrast spot-check on the real surfaces.
    await page.goto('/vaccinations')
    await expect(page.getByTestId('vaccinations-table')).toBeVisible()
    const darkContrast = await measureContrast(page)
    expect(darkContrast).toHaveLength(7)
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-contrast-dark.json'),
      `${JSON.stringify(darkContrast, null, 2)}\n`,
    )
    expect(darkContrast.filter((sample) => sample.ratio < 4.5)).toEqual([])

    // Dark rails at 1024 and 900 — mark only.
    await page.goto('/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    const sidebar = page.getByTestId('app-sidebar')
    await page.setViewportSize({ width: 1024, height: 768 })
    await expect(sidebar).toHaveAttribute('data-state', 'expanded')
    await page.getByTestId('sidebar-toggle').click()
    await expect(sidebar).toHaveAttribute('data-state', 'collapsed')
    await expect(sidebar.getByTestId('petlog-wordmark')).toHaveCount(0)
    await expect(sidebar.getByTestId('petlog-mark')).toBeVisible()
    await shot(page, 'petlog-dark-rail-1024.png')
    await page.setViewportSize({ width: 900, height: 800 })
    await expect(sidebar).toHaveAttribute('data-state', 'collapsed')
    await shot(page, 'petlog-dark-rail-900.png')

    // dark → system returns to light with the next name.
    await page.getByTestId('header-theme-toggle').click()
    await expect(page.getByTestId('header-theme-toggle')).toHaveAccessibleName(
      'Switch to light theme',
    )
    await expect(page.locator('html')).not.toHaveClass(/dark/)
  })
})

test.describe('@t10 toggle fallbacks', () => {
  test('prefers-reduced-motion: instant flip, no view transition, complete dark viewport', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(recordViewTransitions)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seedOwnerOnly(page)
    await expect(page.locator('html')).not.toHaveClass(/dark/)
    // Tri-state: system (light) → light preference → dark preference.
    await page.getByTestId('header-theme-toggle').click()
    await page.getByTestId('header-theme-toggle').click()
    await page.waitForTimeout(400)
    const probe = await page.evaluate(() => {
      const scoped = window as unknown as { __t10VtCalls: number }
      const doc = document as AnimationsDocument
      return {
        calls: scoped.__t10VtCalls,
        dark: document.documentElement.classList.contains('dark'),
        geometry: document.documentElement.style.getPropertyValue('--theme-toggle-r'),
        circleAnimations: doc
          .getAnimations({ subtree: true })
          .filter(
            (animation) =>
              (animation as unknown as { animationName?: string }).animationName === 'theme-circle',
          ).length,
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        sidebarBackground: getComputedStyle(
          document.querySelector('[data-testid="app-sidebar"]') as Element,
        ).backgroundColor,
        headerBackground: getComputedStyle(
          document.querySelector('[data-testid="app-header"]') as Element,
        ).backgroundColor,
      }
    })
    expect(probe.calls).toBe(0)
    expect(probe.geometry).toBe('')
    expect(probe.circleAnimations).toBe(0)
    expect(probe.dark).toBe(true)
    expect(probe.bodyBackground).toBe('rgb(20, 23, 26)')
    expect(probe.sidebarBackground).toBe('rgb(20, 23, 26)')
    expect(probe.headerBackground).toBe('rgb(20, 23, 26)')
    await shot(page, 'petlog-dark-toggle-reduced-motion-1440.png')
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-fallback-reduced-motion.json'),
      `${JSON.stringify(probe, null, 2)}\n`,
    )
  })

  test('missing startViewTransition: clean flip, no geometry, no error', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(() => {
      Object.defineProperty(Document.prototype, 'startViewTransition', {
        value: undefined,
        configurable: true,
        writable: true,
      })
    })
    await seedOwnerOnly(page)
    await expect(page.locator('html')).not.toHaveClass(/dark/)
    expect(await page.evaluate(() => typeof document.startViewTransition)).toBe('undefined')
    // Tri-state: system (light) → light preference → dark preference.
    await page.getByTestId('header-theme-toggle').click()
    await page.getByTestId('header-theme-toggle').click()
    await page.waitForTimeout(400)
    const probe = await page.evaluate(() => {
      const doc = document as AnimationsDocument
      return {
        available: typeof document.startViewTransition,
        dark: document.documentElement.classList.contains('dark'),
        geometry: document.documentElement.style.getPropertyValue('--theme-toggle-r'),
        circleAnimations: doc
          .getAnimations({ subtree: true })
          .filter(
            (animation) =>
              (animation as unknown as { animationName?: string }).animationName === 'theme-circle',
          ).length,
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        topNavBackground: getComputedStyle(
          document.querySelector('[data-testid="app-header"]') as Element,
        ).backgroundColor,
      }
    })
    expect(probe.available).toBe('undefined')
    expect(probe.geometry).toBe('')
    expect(probe.circleAnimations).toBe(0)
    expect(probe.dark).toBe(true)
    expect(probe.bodyBackground).toBe('rgb(20, 23, 26)')
    expect(probe.topNavBackground).toBe('rgb(20, 23, 26)')
    await shot(page, 'petlog-dark-toggle-no-view-transition-1440.png')
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-fallback-no-view-transition.json'),
      `${JSON.stringify(probe, null, 2)}\n`,
    )
  })
})

/* -------------------------------------------------------------- icon sheet */

test.describe('@t10 icons', () => {
  test('shipped icons render at 16/32/180 px on light and dark chrome', async ({ page }) => {
    const dataUrl = (file: string): string =>
      `data:image/png;base64,${readFileSync(path.join(PUBLIC, file)).toString('base64')}`
    const favicon = dataUrl('favicon-32.png')
    const touch = dataUrl('apple-touch-icon.png')

    const row = (label: string, background: string, foreground: string, filter: string) => `
      <div class="row" style="background:${background};color:${foreground};${filter}">
        <span class="label">${label}</span>
        <figure><img src="${favicon}" width="16" height="16" alt="16 px" /><figcaption>16</figcaption></figure>
        <figure><img src="${favicon}" width="32" height="32" alt="32 px" /><figcaption>32</figcaption></figure>
        <figure><img src="${touch}" width="180" height="180" alt="180 px" /><figcaption>180</figcaption></figure>
      </div>`
    const html = `<!doctype html><html><head><meta charset="utf-8" /><style>
      * { box-sizing: border-box; }
      body { margin: 0; font: 12px/1.4 system-ui, sans-serif; }
      .row { display:flex; align-items:flex-end; gap:28px; padding:20px 28px; }
      .label { width: 92px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
      figure { margin: 0; display:flex; flex-direction:column; align-items:center; gap:6px; }
      figcaption { font-size: 11px; opacity: .75; }
    </style></head><body>
      ${row('Light chrome', '#faf8f5', '#1b1a18', '')}
      ${row('Dark chrome', '#14171a', '#f4f1ec', '')}
      ${row('Greyscale', '#ffffff', '#1b1a18', 'filter: grayscale(1);')}
    </body></html>`
    await page.setViewportSize({ width: 760, height: 460 })
    await page.setContent(html, { waitUntil: 'load' })
    await page.waitForFunction(() => [...document.images].every((image) => image.naturalWidth > 0))
    const dims = await page.evaluate(() =>
      [...document.images].map((image) => ({
        alt: image.alt,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
        renderedWidth: image.width,
        renderedHeight: image.height,
      })),
    )
    expect(dims).toHaveLength(9)
    for (const image of dims) {
      const expected = Number.parseInt(image.alt, 10)
      expect(image.naturalWidth, `${image.alt}: natural width`).toBeGreaterThanOrEqual(32)
      expect(image.renderedWidth, `${image.alt}: rendered width`).toBe(expected)
    }
    await page.screenshot({ path: path.join(SHOTS, 'petlog-icon-sizes.png'), fullPage: true })
    writeFileSync(
      path.join(EVIDENCE, 'verify-t10-icon-sheet.json'),
      `${JSON.stringify({ rendered: dims }, null, 2)}\n`,
    )
  })
})
