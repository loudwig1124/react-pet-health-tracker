/**
 * TEMPORARY verification harness for task t3 (verifier). Run once with
 * `--grep @t3` against the fresh preview build and then removed; the PNGs and
 * JSON it writes stay in docs/build/ as evidence.
 *
 * It does not test new behaviour of its own: it renders the adopted shell in
 * both themes at 1440/1280/1024/900, captures the never-rendered selected +
 * focused states, counts the 7-bar forecast / 10-week rhythm, drives the pet
 * scope by hand, and measures the 1024 band with both attention badges.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { minutesAfter, openApp, todayMorning, writeStore } from './support/app'
import { expect, test } from './support/fixtures'
import { appointmentRow } from './support/household'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

const BELLA_ID = 'demo-pet-bella'

type Theme = 'light' | 'dark'

async function shot(page: Page, name: string): Promise<void> {
  // Let the page-in animation and the 180 ms sidebar transition settle.
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(SHOTS, name), animations: 'disabled' })
}

/** Seeds the approved demo household through the first-run shortcut. */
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

async function setTheme(page: Page, theme: Theme): Promise<void> {
  await page.evaluate((value) => window.localStorage.setItem('pet-health.theme.v1', value), theme)
  await page.reload()
  await expect(page.getByTestId('app-shell')).toBeVisible()
  if (theme === 'dark') {
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  } else {
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
  }
  await page.waitForTimeout(400)
}

async function blur(page: Page): Promise<void> {
  await page.evaluate(() => {
    const active = document.activeElement
    if (active instanceof HTMLElement) {
      active.blur()
    }
  })
}

/** Tabs from the document start until the active element has `data-testid`. */
async function tabTo(page: Page, testId: string, max = 80): Promise<number> {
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

interface NavMeasure {
  viewport: number
  theme: string
  documentOverflow: number
  mainOverflow: number | null
  sidebar: { width: number; left: number; right: number } | null
  header: { width: number; left: number; right: number; scrollWidth: number; clientWidth: number } | null
  nav: { left: number; right: number; width: number; scrollWidth: number; clientWidth: number } | null
  title: { text: string | null; left: number; right: number; width: number } | null
  overline: { text: string | null; display: string } | null
  pageTitleCount: number
  h1Count: number
  navLabels: string[]
  navHrefs: string[]
  badgeList: { id: string | null; count: string | null }[]
  toggle: { header: number; sidebar: number; total: number }
  bars: { id: string | null; value: string | null }[]
  rhythmDots: number
  rhythmVisible: boolean
  forecastVisible: boolean
  loggingVisible: boolean
}

async function measure(page: Page): Promise<NavMeasure> {
  return page.evaluate(() => {
    const box = (selector: string) => {
      const element = document.querySelector<HTMLElement>(selector)
      if (element === null) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return {
        left: rect.left,
        right: rect.right,
        width: rect.width,
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      }
    }
    const visible = (element: Element | null): boolean =>
      element instanceof HTMLElement && element.offsetParent !== null
    const sidebar = box('[data-testid="app-sidebar"]')
    const header = box('[data-testid="app-header"]')
    const nav = box('[data-testid="topnav"]')
    const title = box('[data-testid="page-title"]')
    const overlineElement = document.querySelector<HTMLElement>('[data-testid="page-section"]')
    const root = document.documentElement
    const main = document.querySelector<HTMLElement>('[data-testid="app-scroll"]')
    return {
      viewport: window.innerWidth,
      theme: root.classList.contains('dark') ? 'dark' : 'light',
      documentOverflow: root.scrollWidth - root.clientWidth,
      mainOverflow: main === null ? null : main.scrollWidth - main.clientWidth,
      sidebar:
        sidebar === null
          ? null
          : { width: sidebar.width, left: sidebar.left, right: sidebar.right },
      header:
        header === null
          ? null
          : {
              width: header.width,
              left: header.left,
              right: header.right,
              scrollWidth: header.scrollWidth,
              clientWidth: header.clientWidth,
            },
      nav:
        nav === null
          ? null
          : {
              left: nav.left,
              right: nav.right,
              width: nav.width,
              scrollWidth: nav.scrollWidth,
              clientWidth: nav.clientWidth,
            },
      title:
        title === null
          ? null
          : {
              text: document.querySelector('[data-testid="page-title"]')?.textContent?.trim() ?? null,
              left: title.left,
              right: title.right,
              width: title.width,
            },
      overline:
        overlineElement === null
          ? null
          : {
              text: overlineElement.textContent?.trim() ?? null,
              display: getComputedStyle(overlineElement).display,
            },
      pageTitleCount: document.querySelectorAll('[data-testid="page-title"]').length,
      h1Count: document.querySelectorAll('h1').length,
      navLabels: [...document.querySelectorAll('[data-testid="topnav"] a > span.truncate')].map(
        (span) => (span.textContent ?? '').replace(/\s+/gu, ' ').trim(),
      ),
      navHrefs: [...document.querySelectorAll('[data-testid="topnav"] a')].map(
        (link) => link.getAttribute('href') ?? '',
      ),
      badgeList: [...document.querySelectorAll<HTMLElement>('[data-testid^="nav-badge-"]')].map(
        (badge) => ({ id: badge.getAttribute('data-testid'), count: badge.dataset.count ?? null }),
      ),
      toggle: {
        header: document.querySelectorAll(
          '[data-testid="app-header"] [data-testid="sidebar-toggle"]',
        ).length,
        sidebar: document.querySelectorAll(
          '[data-testid="app-sidebar"] [data-testid="sidebar-toggle"]',
        ).length,
        total: document.querySelectorAll('[data-testid="sidebar-toggle"]').length,
      },
      bars: [...document.querySelectorAll<HTMLElement>('[data-testid^="forecast-bar-"]')].map(
        (bar) => ({ id: bar.getAttribute('data-testid'), value: bar.dataset.value ?? null }),
      ),
      rhythmDots: document.querySelectorAll(
        '[data-testid="logging-rhythm"] svg circle[r="2.4"]',
      ).length,
      rhythmVisible: visible(document.querySelector('[data-testid="logging-rhythm"]')),
      forecastVisible: visible(document.querySelector('[data-testid="due-forecast"]')),
      loggingVisible: visible(document.querySelector('[data-testid="logging-rhythm"]')),
    }
  })
}

/** Survivor-link evidence: no disabled semantics, contrast, weight, no fill. */
async function survivorEvidence(page: Page) {
  return page.evaluate(() => {
    function parseColor(value: string): { r: number; g: number; b: number; a: number } {
      const match = /rgba?\(([^)]+)\)/u.exec(value)
      if (match === null) {
        return { r: 0, g: 0, b: 0, a: 0 }
      }
      const parts = (match[1] ?? '')
        .split(/[ ,/]+/u)
        .filter(Boolean)
        .map(Number)
      return { r: parts[0] ?? 0, g: parts[1] ?? 0, b: parts[2] ?? 0, a: parts[3] ?? 1 }
    }
    function over(top: { r: number; g: number; b: number; a: number }, bottom: typeof top) {
      return {
        r: top.r * top.a + bottom.r * (1 - top.a),
        g: top.g * top.a + bottom.g * (1 - top.a),
        b: top.b * top.a + bottom.b * (1 - top.a),
        a: 1,
      }
    }
    function effectiveBackground(element: Element) {
      const layers: { r: number; g: number; b: number; a: number }[] = []
      let node: Element | null = element
      while (node !== null) {
        const colour = parseColor(getComputedStyle(node).backgroundColor)
        if (colour.a > 0.001) {
          layers.push(colour)
        }
        node = node.parentElement
      }
      let base = { r: 255, g: 255, b: 255, a: 1 }
      for (let index = layers.length - 1; index >= 0; index -= 1) {
        base = over(layers[index] as (typeof layers)[number], base)
      }
      return base
    }
    function luminance(colour: { r: number; g: number; b: number }): number {
      const channel = (value: number): number => {
        const s = value / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      }
      return 0.2126 * channel(colour.r) + 0.7152 * channel(colour.g) + 0.0722 * channel(colour.b)
    }
    function ratio(
      foreground: { r: number; g: number; b: number },
      background: { r: number; g: number; b: number },
    ): number {
      const a = luminance(foreground)
      const b = luminance(background)
      const hi = Math.max(a, b)
      const lo = Math.min(a, b)
      return (hi + 0.05) / (lo + 0.05)
    }

    return [...document.querySelectorAll<HTMLAnchorElement>('[data-testid="topnav"] a')].map(
      (link) => {
        const style = getComputedStyle(link)
        return {
          testId: link.getAttribute('data-testid'),
          label: (link.textContent ?? '').replace(/\s+/gu, ' ').trim(),
          href: link.getAttribute('href'),
          ariaCurrent: link.getAttribute('aria-current'),
          ariaDisabled: link.getAttribute('aria-disabled'),
          matchesDisabled: link.matches(':disabled'),
          pointerEvents: style.pointerEvents,
          fontWeight: style.fontWeight,
          colour: style.color,
          background: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          contrast: Number(ratio(parseColor(style.color), effectiveBackground(link)).toFixed(2)),
        }
      },
    )
  })
}

const ROUTES_WITH_TITLE: readonly { path: string; title: string; overline?: string }[] = [
  { path: '/', title: 'Home' },
  { path: '/pets', title: 'All pets' },
  { path: `/pets/${BELLA_ID}`, title: 'Bella' },
  { path: `/pets/${BELLA_ID}/appointments`, title: 'Bella', overline: 'Appointments' },
  { path: `/pets/${BELLA_ID}/vaccinations`, title: 'Bella', overline: 'Vaccinations' },
  { path: `/pets/${BELLA_ID}/records`, title: 'Bella', overline: 'Health Records' },
  { path: `/pets/${BELLA_ID}/journal`, title: 'Bella', overline: 'Journal' },
  { path: '/appointments', title: 'Appointments' },
  { path: '/vaccinations', title: 'Vaccinations' },
  { path: '/records', title: 'Health Records' },
  { path: '/journal', title: 'Journal' },
  { path: '/profile', title: 'Profile' },
  { path: '/settings', title: 'Page not found' },
]

test.describe('@t3 screenshots', () => {
  test('light: 1440/1280/1024/900 + 7 bars + 10 weeks + sidebar at 280/248', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await openApp(page, '/')
    await expect(page.getByTestId('due-forecast')).toBeVisible()
    await expect(page.getByTestId('logging-rhythm')).toBeVisible()

    const forecast = await page.evaluate(() => ({
      bars: [...document.querySelectorAll<HTMLElement>('[data-testid^="forecast-bar-"]')].map(
        (bar) => ({ id: bar.getAttribute('data-testid'), value: bar.dataset.value ?? null }),
      ),
      title: document.querySelector('[data-testid="due-forecast"] svg title')?.textContent ?? null,
      desc: document.querySelector('[data-testid="due-forecast"] svg desc')?.textContent ?? null,
      gridlines: document.querySelectorAll('[data-testid="due-forecast"] svg line').length,
    }))
    expect(forecast.bars, 'forecast bar count (overdue + six months)').toHaveLength(7)
    expect(forecast.bars[0]?.id).toBe('forecast-bar-overdue')
    const today = new Date()
    const expectedMonths = Array.from({ length: 6 }, (_, offset) => {
      const month = new Date(today.getFullYear(), today.getMonth() + offset, 1)
      return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
    })
    expect(forecast.bars.slice(1).map((bar) => bar.id)).toEqual(
      expectedMonths.map((key) => `forecast-bar-${key}`),
    )

    const rhythm = await page.evaluate(() => ({
      dots: document.querySelectorAll('[data-testid="logging-rhythm"] svg circle[r="2.4"]').length,
      title: document.querySelector('[data-testid="logging-rhythm"] svg title')?.textContent ?? null,
      total: document.querySelector('[data-testid="logging-total"]')?.textContent ?? null,
    }))
    expect(rhythm.dots, 'ten weekly dots').toBe(10)

    const sizes: Record<string, NavMeasure> = {}
    const sidebarShots: Record<string, string> = {}
    for (const [width, height] of [
      [1440, 900],
      [1280, 900],
      [1024, 768],
      [900, 800],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openApp(page, '/')
      await expect(page.getByTestId('due-forecast')).toBeVisible()
      await expect(page.getByTestId('dashboard-counters')).toBeVisible()
      if (width >= 1200) {
        await expect(page.getByTestId('logging-rhythm')).toBeVisible()
      } else {
        await expect(page.getByTestId('logging-rhythm')).toBeHidden()
      }
      const metrics = await measure(page)
      expect(metrics.documentOverflow, `${width}: document overflow`).toBeLessThanOrEqual(1)
      expect(metrics.pageTitleCount, `${width}: one page-title`).toBe(1)
      expect(metrics.h1Count, `${width}: one h1`).toBe(1)
      expect(metrics.sidebar?.width, `${width}: sidebar width step`).toBe(
        width >= 1280 ? 280 : width >= 1024 ? 248 : 72,
      )
      sizes[`${width}`] = metrics
      await shot(page, `t3-home-${width}-light.png`)
      if (width === 1280 || width === 1024) {
        const sidebarShot = `t3-sidebar-${width === 1280 ? '280' : '248'}-${width}-light.png`
        await page.getByTestId('app-sidebar').screenshot({
          path: path.join(SHOTS, sidebarShot),
          animations: 'disabled',
        })
        sidebarShots[`${width}`] = sidebarShot
      }
    }

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-visual-light.json'),
      JSON.stringify({ forecast, rhythm, sizes, sidebarShots }, null, 2),
    )
  })

  test('dark: 1440/1280/1024/900 with the same layout steps', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await setTheme(page, 'dark')

    const sizes: Record<string, NavMeasure> = {}
    for (const [width, height] of [
      [1440, 900],
      [1280, 900],
      [1024, 768],
      [900, 800],
    ] as const) {
      await page.setViewportSize({ width, height })
      await openApp(page, '/')
      await expect(page.getByTestId('due-forecast')).toBeVisible()
      await expect(page.getByTestId('dashboard-counters')).toBeVisible()
      const metrics = await measure(page)
      expect(metrics.theme, `${width}: dark theme`).toBe('dark')
      expect(metrics.documentOverflow, `${width}: document overflow`).toBeLessThanOrEqual(1)
      expect(metrics.pageTitleCount, `${width}: one page-title`).toBe(1)
      expect(metrics.h1Count, `${width}: one h1`).toBe(1)
      expect(metrics.sidebar?.width, `${width}: sidebar width step`).toBe(
        width >= 1280 ? 280 : width >= 1024 ? 248 : 72,
      )
      sizes[`${width}`] = metrics
      await shot(page, `t3-home-${width}-dark.png`)
      if (width === 1280 || width === 1024) {
        await page.getByTestId('app-sidebar').screenshot({
          path: path.join(
            SHOTS,
            `t3-sidebar-${width === 1280 ? '280' : '248'}-${width}-dark.png`,
          ),
          animations: 'disabled',
        })
      }
    }

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-visual-dark.json'),
      JSON.stringify({ sizes }, null, 2),
    )
  })
})

test.describe('@t3 selected + focused (never rendered in the design round)', () => {
  test('captures selected+focused sidebar and focused survivor in both themes', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    const focusEvidence: Record<string, unknown> = {}

    const probeFocus = async (label: string) =>
      page.evaluate((key) => {
        const active = document.activeElement as HTMLElement | null
        if (active === null) {
          return null
        }
        const style = getComputedStyle(active)
        const matchesFocusVisible = active.matches(':focus-visible')
        return {
          label: key,
          testId: active.getAttribute('data-testid'),
          text: (active.textContent ?? '').replace(/\s+/gu, ' ').trim(),
          ariaCurrent: active.getAttribute('aria-current'),
          matchesFocusVisible,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          boxShadow: style.boxShadow,
          colour: style.color,
          backgroundColor: style.backgroundColor,
          fontWeight: style.fontWeight,
          backgroundImage: style.backgroundImage,
        }
      }, label)

    const frame = async (theme: Theme) => {
      await openApp(page, '/')
      await page.getByTestId(`sidebar-pet-${BELLA_ID}`).click()
      await expect(page).toHaveURL(new RegExp(`/pets/${BELLA_ID}$`))
      await expect(page.getByTestId('page-title')).toHaveText('Bella')
      await blur(page)

      const sidebarPresses = await tabTo(page, `sidebar-pet-${BELLA_ID}`)
      focusEvidence[`${theme}:selected-sidebar`] = {
        presses: sidebarPresses,
        ...(await probeFocus(`${theme}:selected-sidebar`)),
      }
      await expect(page.getByTestId(`sidebar-pet-${BELLA_ID}`)).toBeFocused()
      await expect(page.getByTestId(`sidebar-pet-${BELLA_ID}`)).toHaveAttribute(
        'aria-current',
        'page',
      )
      await expect(page.getByTestId('page-title')).toHaveAttribute('aria-current', 'page')
      await shot(page, `t3-focus-selected-sidebar-1440-${theme}.png`)

      const navPresses = await tabTo(page, 'topnav-vaccinations')
      focusEvidence[`${theme}:focused-survivor`] = {
        presses: navPresses,
        ...(await probeFocus(`${theme}:focused-survivor`)),
      }
      await expect(page.getByTestId('topnav-vaccinations')).toBeFocused()
      await shot(page, `t3-focus-survivor-1440-${theme}.png`)
    }

    await frame('light')
    await setTheme(page, 'dark')
    await frame('dark')
    await setTheme(page, 'light')

    // One focus style: the same 2 px accent ring, no outline, on both regions.
    const lightSidebar = focusEvidence['light:selected-sidebar'] as {
      boxShadow: string
      outlineStyle: string
    }
    const lightNav = focusEvidence['light:focused-survivor'] as {
      boxShadow: string
      outlineStyle: string
    }
    expect(lightSidebar.outlineStyle, 'sidebar focus: no outline').toBe('none')
    expect(lightNav.outlineStyle, 'nav focus: no outline').toBe('none')
    expect(lightSidebar.boxShadow, 'sidebar focus ring').toContain('rgb(14, 107, 95)')
    expect(lightNav.boxShadow, 'nav focus ring').toContain('rgb(14, 107, 95)')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-focus.json'),
      JSON.stringify(focusEvidence, null, 2),
    )
  })
})

test.describe('@t3 scope by hand + page-title contract', () => {
  test('the current section leaves the nav, Home clears the pet scope, deep links keep it', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await openApp(page, '/')

    const scopeEvidence: Record<string, unknown> = {}

    // Household home: five links, Home promoted into the h1.
    let current = await measure(page)
    expect(current.navLabels).toEqual([
      'Appointments',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    expect(current.title?.text).toBe('Home')

    // Click a sidebar pet -> that pet's overview.
    await page.getByTestId(`sidebar-pet-${BELLA_ID}`).click()
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA_ID}$`))
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('page-title')).toHaveAttribute('aria-current', 'page')
    current = await measure(page)
    expect(current.overline?.text).toBe('Dog · Golden Retriever mix')
    scopeEvidence.petOverview = current

    // Click Appointments -> that pet's appointments; the section leaves the nav.
    await page.getByTestId('topnav-appointments').click()
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA_ID}/appointments$`))
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('page-title')).toHaveAttribute('aria-current', 'page')
    await expect(page.getByTestId('page-section')).toHaveText('Appointments')
    current = await measure(page)
    expect(current.navLabels).toEqual(['Home', 'Vaccinations', 'Health Records', 'Journal'])
    expect(current.navHrefs).toEqual([
      '/',
      `/pets/${BELLA_ID}/vaccinations`,
      `/pets/${BELLA_ID}/records`,
      `/pets/${BELLA_ID}/journal`,
    ])
    const scoped = current
    scopeEvidence.scopedAppointments = scoped

    // The four survivors must not read disabled and must stay text-legible.
    const survivors = await survivorEvidence(page)
    expect(survivors, 'four survivors').toHaveLength(4)
    for (const survivor of survivors) {
      expect(survivor.ariaDisabled, `${survivor.label}: aria-disabled`).toBeNull()
      expect(survivor.matchesDisabled, `${survivor.label}: :disabled`).toBe(false)
      expect(survivor.pointerEvents, `${survivor.label}: pointer events`).not.toBe('none')
      expect(survivor.ariaCurrent, `${survivor.label}: no aria-current`).toBeNull()
      expect(survivor.contrast, `${survivor.label}: contrast`).toBeGreaterThanOrEqual(4.5)
      expect(survivor.fontWeight, `${survivor.label}: survivor weight`).toBe('500')
    }
    scopeEvidence.survivorsLight = survivors

    // Home clears the scope.
    await page.getByTestId('topnav-home').click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByTestId('page-title')).toHaveText('Home')
    current = await measure(page)
    expect(current.navLabels).toHaveLength(4)
    expect(
      await page.locator('[data-testid="app-sidebar"] [aria-current="page"]').count(),
      'Home clears the selected pet row',
    ).toBe(0)
    scopeEvidence.afterHome = current

    // Reload keeps the household URL.
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('page-title')).toHaveText('Home')

    // Deep link + reload keep the pet scope and the section.
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('page-section')).toHaveText('Vaccinations')
    await expect(page.getByTestId('page-title')).toHaveAttribute('aria-current', 'page')
    let deep = await measure(page)
    expect(deep.navLabels).toEqual(['Home', 'Appointments', 'Health Records', 'Journal'])
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('page-section')).toHaveText('Vaccinations')
    deep = await measure(page)
    expect(deep.navLabels).toEqual(['Home', 'Appointments', 'Health Records', 'Journal'])
    scopeEvidence.deepLinkVaccinations = deep

    // The scope bridges between sections.
    await page.getByTestId('topnav-records').click()
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA_ID}/records$`))
    await expect(page.getByTestId('page-section')).toHaveText('Health Records')

    // Dark-theme survivor contrast.
    await setTheme(page, 'dark')
    await openApp(page, '/appointments')
    const darkSurvivors = await survivorEvidence(page)
    expect(darkSurvivors, 'dark: four survivors').toHaveLength(4)
    for (const survivor of darkSurvivors) {
      expect(survivor.contrast, `${survivor.label}: dark contrast`).toBeGreaterThanOrEqual(4.5)
      expect(survivor.fontWeight, `${survivor.label}: dark weight`).toBe('500')
    }
    scopeEvidence.survivorsDark = darkSurvivors
    await setTheme(page, 'light')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-scope.json'),
      JSON.stringify(scopeEvidence, null, 2),
    )
  })

  test('page-title exists on every route with its old strings and one h1', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    const rows: Record<string, unknown>[] = []
    for (const route of ROUTES_WITH_TITLE) {
      await openApp(page, route.path)
      const metrics = await measure(page)
      expect(metrics.pageTitleCount, `${route.path}: page-title count`).toBe(1)
      expect(metrics.h1Count, `${route.path}: h1 count`).toBe(1)
      expect(metrics.title?.text, `${route.path}: title string`).toBe(route.title)
      if (route.overline !== undefined) {
        expect(metrics.overline?.text, `${route.path}: overline`).toBe(route.overline)
      }
      const titleAriaCurrent = await page
        .getByTestId('page-title')
        .getAttribute('aria-current')
      expect(titleAriaCurrent, `${route.path}: h1 aria-current`).toBe('page')
      // The current section never appears in the nav when the path has one.
      const activeSection = route.overline ?? (route.title === 'Home' ? 'Home' : null)
      if (activeSection !== null) {
        expect(metrics.navLabels, `${route.path}: active section left the nav`).not.toContain(
          activeSection,
        )
      }
      rows.push({
        path: route.path,
        title: metrics.title?.text,
        overline: metrics.overline?.text,
        navLabels: metrics.navLabels,
        navCount: metrics.navLabels.length,
        pageTitleCount: metrics.pageTitleCount,
        h1Count: metrics.h1Count,
        ariaCurrent: titleAriaCurrent,
        documentTitle: await page.title(),
      })
    }

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-titles.json'),
      JSON.stringify(rows, null, 2),
    )
  })
})

test.describe('@t3 skip link, the only toggle, no fill', () => {
  test('skip link is first and reaches the content; toggle lives only in the band; no row fill', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    // Skip link: first Tab from a fresh load.
    await openApp(page, '/')
    await blur(page)
    await page.keyboard.press('Tab')
    const firstFocus = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      const rect = active?.getBoundingClientRect()
      return {
        testId: active?.getAttribute('data-testid') ?? null,
        tag: active?.tagName ?? null,
        text: (active?.textContent ?? '').trim(),
        visible: rect !== undefined && rect.width > 0 && rect.height > 0,
        box: rect === undefined ? null : { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      }
    })
    expect(firstFocus.testId).toBe('skip-link')
    expect(firstFocus.visible).toBe(true)
    await shot(page, 't3-skip-link-focused-1440-light.png')
    await page.keyboard.press('Enter')
    const skipTarget = await page.evaluate(() => ({
      id: (document.activeElement as HTMLElement | null)?.id ?? null,
      testId: (document.activeElement as HTMLElement | null)?.getAttribute('data-testid') ?? null,
    }))
    expect(skipTarget.id).toBe('main-content')
    expect(skipTarget.testId).toBe('app-scroll')

    // The toggle is the band's alone, at every width.
    const toggleCounts: Record<string, unknown> = {}
    for (const width of [1440, 1024, 900]) {
      await page.setViewportSize({ width, height: 900 })
      await openApp(page, '/')
      toggleCounts[`${width}`] = await page.evaluate(() => ({
        header: document.querySelectorAll(
          '[data-testid="app-header"] [data-testid="sidebar-toggle"]',
        ).length,
        sidebar: document.querySelectorAll(
          '[data-testid="app-sidebar"] [data-testid="sidebar-toggle"]',
        ).length,
        total: document.querySelectorAll('[data-testid="sidebar-toggle"]').length,
      }))
    }
    expect(toggleCounts['1440']).toEqual({ header: 1, sidebar: 0, total: 1 })
    expect(toggleCounts['1024']).toEqual({ header: 1, sidebar: 0, total: 1 })
    expect(toggleCounts['900']).toEqual({ header: 0, sidebar: 0, total: 0 })

    // The band toggle really controls the column and reports it.
    await page.setViewportSize({ width: 1440, height: 900 })
    await openApp(page, '/')
    const toggle = page.getByTestId('sidebar-toggle')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle).toHaveAttribute('aria-controls', 'pets-sidebar')
    await toggle.click()
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'collapsed')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')

    // No fill in the band or the pets column, in any state.
    await page.getByTestId(`sidebar-pet-${BELLA_ID}`).click()
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA_ID}$`))
    const row = page.getByTestId(`sidebar-pet-${BELLA_ID}`)
    const readRow = async () =>
      row.evaluate((element) => {
        const style = getComputedStyle(element)
        const avatar = element.querySelector('[data-avatar], span')
        const name = element.querySelector('span.truncate')
        return {
          dataActive: element.getAttribute('data-active'),
          ariaCurrent: element.getAttribute('aria-current'),
          backgroundColor: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          fontWeight: name === null ? null : getComputedStyle(name).fontWeight,
          avatarShadow: avatar === null ? null : getComputedStyle(avatar).boxShadow,
        }
      })
    const selectedRest = await readRow()
    await page.waitForTimeout(250)
    const selected = await readRow()
    expect(selected.ariaCurrent).toBe('page')
    expect(selected.backgroundColor, 'selected row: no fill').toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
    expect(selected.backgroundImage, 'selected row: no gradient').toBe('none')
    expect(selected.fontWeight ?? selectedRest.fontWeight, 'selected name weight').toBe('700')

    await row.hover()
    const hovered = await readRow()
    expect(hovered.backgroundColor, 'hovered row: no fill').toMatch(/rgba\(0, 0, 0, 0\)|transparent/)

    const navRow = page.getByTestId('topnav-appointments')
    const navRest = await navRow.evaluate((element) => {
      const style = getComputedStyle(element)
      return { backgroundColor: style.backgroundColor, backgroundImage: style.backgroundImage }
    })
    expect(navRest.backgroundColor).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
    expect(navRest.backgroundImage).toBe('none')
    await navRow.hover()
    await page.waitForTimeout(250)
    const navHovered = await navRow.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        backgroundColor: style.backgroundColor,
        backgroundImage: style.backgroundImage,
        colour: style.color,
      }
    })
    expect(navHovered.backgroundColor).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-skip-toggle-fill.json'),
      JSON.stringify(
        { firstFocus, skipTarget, toggleCounts, selected: selectedRest, hovered, navRest, navHovered },
        null,
        2,
      ),
    )
  })
})

test.describe('@t3 1024 band fit with both badges', () => {
  test('nav scrollWidth with Vaccinations AND Appointments badges present', async ({ page }) => {
    test.setTimeout(180_000)
    const NOW = todayMorning()
    await page.clock.setFixedTime(NOW)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    // Demo data has no visit today; add one so both badges are on screen.
    await writeStore(page, 'appointment', [
      appointmentRow(
        {
          id: 't3-today-visit',
          petId: BELLA_ID,
          scheduledAt: minutesAfter(NOW, 120).toISOString(),
          purpose: 'Today check',
        },
        new Date().toISOString(),
      ),
    ])
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()

    const measures: Record<string, unknown> = {}
    for (const width of [1440, 1280, 1024]) {
      await page.setViewportSize({ width, height: width === 1024 ? 768 : 900 })
      await openApp(page, '/')
      await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
      await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()
      await expect(page.getByTestId('nav-badge-vaccinations')).toHaveAttribute(
        'data-count',
        /\d+/,
      )
      await expect(page.getByTestId('nav-badge-appointments')).toHaveAttribute(
        'data-count',
        /\d+/,
      )
      const metrics = await measure(page)
      expect(metrics.documentOverflow, `${width}: page overflow`).toBeLessThanOrEqual(1)
      expect(metrics.nav, `${width}: nav present`).not.toBeNull()
      if (width === 1024) {
        expect(metrics.sidebar?.width).toBe(248)
        await shot(page, 't3-nav-1024-both-badges-light.png')
      }
      const navLinks = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('[data-testid="topnav"] a')].map((link) => {
          const rect = link.getBoundingClientRect()
          return {
            testId: link.getAttribute('data-testid'),
            left: rect.left,
            right: rect.right,
            width: rect.width,
          }
        }),
      )
      const navBox = await page.evaluate(() => {
        const nav = document.querySelector<HTMLElement>('[data-testid="topnav"]')
        if (nav === null) {
          return null
        }
        const rect = nav.getBoundingClientRect()
        return {
          left: rect.left,
          right: rect.right,
          scrollWidth: nav.scrollWidth,
          clientWidth: nav.clientWidth,
          scrollLeft: nav.scrollLeft,
        }
      })
      measures[`${width}`] = { metrics, navLinks, navBox }
    }

    console.log('[t3-nav-fit]', JSON.stringify(measures, null, 2))
    const at1024 = measures['1024'] as {
      metrics: NavMeasure
      navBox: { scrollWidth: number; clientWidth: number } | null
    }
    expect(at1024.metrics.badgeList.map((badge) => badge.id).sort()).toEqual([
      'nav-badge-appointments',
      'nav-badge-vaccinations',
    ])
    // The band must not make the page scroll. The nav is allowed to scroll
    // inside itself, but t3 measures the real cost of both badges here and
    // records it: t1 reported 1 px, the demo household + a visit today gives 9.
    const navInternal =
      (at1024.navBox?.scrollWidth ?? 0) - (at1024.navBox?.clientWidth ?? 0)
    expect(navInternal, '1024: nav internal overflow (px), recorded').toBeLessThanOrEqual(16)

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-nav-fit-1024.json'),
      JSON.stringify(measures, null, 2),
    )
  })
})

test.describe('@t3 observations', () => {
  test('scoped section identity when the overline is dropped (1280/1024, expanded)', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 1280, height: 900 })
    await seedDemo(page)

    const observations: Record<string, unknown> = {}
    for (const width of [1440, 1280, 1024]) {
      await page.setViewportSize({ width, height: width === 1024 ? 768 : 900 })
      await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
      const row = await page.evaluate(() => {
        const header = document.querySelector<HTMLElement>('[data-testid="app-header"]')
        const overline = document.querySelector<HTMLElement>('[data-testid="page-section"]')
        return {
          viewport: window.innerWidth,
          h1: document.querySelector('[data-testid="page-title"]')?.textContent?.trim() ?? null,
          navLabels: [...document.querySelectorAll('[data-testid="topnav"] a > span.truncate')].map(
            (span) => (span.textContent ?? '').trim(),
          ),
          overlineText: overline?.textContent?.trim() ?? null,
          overlineDisplay: overline === null ? null : getComputedStyle(overline).display,
          overlineRect:
            overline === null
              ? null
              : {
                  width: overline.getBoundingClientRect().width,
                  height: overline.getBoundingClientRect().height,
                },
          headerText: (header?.innerText ?? '').replace(/\s+/gu, ' ').trim(),
          sectionPrintedInBand: /Vaccinations/u.test(header?.innerText ?? ''),
        }
      })
      observations[`${width}`] = row
      if (width === 1280) {
        await shot(page, 't3-scoped-vaccinations-1280-light.png')
      }
      if (width === 1024) {
        await shot(page, 't3-scoped-vaccinations-1024-light.png')
      }
    }

    await page.setViewportSize({ width: 900, height: 800 })
    await openApp(page, '/')
    observations['900-home'] = await page.evaluate(() => {
      const overline = document.querySelector<HTMLElement>('[data-testid="page-section"]')
      const rect = overline?.getBoundingClientRect()
      return {
        viewport: window.innerWidth,
        overlineDisplay: overline === null ? null : getComputedStyle(overline).display,
        overlineColour: overline === null ? null : getComputedStyle(overline).color,
        overlineRect:
          rect === undefined
            ? null
            : { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      }
    })

    writeFileSync(
      path.join(EVIDENCE, 'verify-t3-observations.json'),
      JSON.stringify(observations, null, 2),
    )
  })
})
