/**
 * TEMPORARY verification harness for task t8 (re-verify the repaired shell,
 * round 2). Run once with `--grep @t8` against the fresh preview build, then
 * removed; the PNGs and JSON it writes stay in docs/build/ as evidence.
 *
 * It binds the four repaired findings in a browser: SHELL-01 (section marker
 * nav XOR h1), SHELL-02 (pet descriptor overline), HOVER-01 (hover paints no
 * rule) and NAV-01 (1024, five links, both badges, no clip), plus both themes
 * at 1440/1024, the selected+focused frames and the single mark.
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
  await page.waitForTimeout(350)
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

interface ShellMeasure {
  viewport: number
  theme: string
  documentOverflow: number
  mainOverflow: number | null
  headerOverflow: number | null
  sidebar: { width: number; left: number; right: number } | null
  nav: { left: number; right: number; clientWidth: number; scrollWidth: number } | null
  navItems: {
    testId: string | null
    label: string
    href: string | null
    ariaCurrent: string | null
    dataActive: string | null
    weight: string
    color: string
    afterContent: string
    afterHeight: string
    afterBackground: string
  }[]
  h1: {
    text: string | null
    ariaCurrent: string | null
    dataCurrentSection: string | null
    afterContent: string
    afterHeight: string
  } | null
  overline: { text: string | null; display: string } | null
  sectionMarkers: { nav: string[]; h1: boolean; count: number }
  ariaCurrentPage: string[]
  marks: { petlogMark: number; bandBrand: number; sidebarBrand: number; wordmark: number }
  pageTitleCount: number
  h1Count: number
  headerText: string
  bodyColor: string
}

async function measure(page: Page): Promise<ShellMeasure> {
  return page.evaluate(() => {
    const rect = (selector: string) => {
      const element = document.querySelector<HTMLElement>(selector)
      if (element === null) {
        return null
      }
      const box = element.getBoundingClientRect()
      return { left: box.left, right: box.right, width: box.width }
    }
    const after = (element: Element | null) => {
      if (element === null) {
        return { content: '', height: '', background: '' }
      }
      const style = getComputedStyle(element, '::after')
      return {
        content: style.content,
        height: style.height,
        background: style.backgroundColor,
      }
    }
    const nav = document.querySelector<HTMLElement>('[data-testid="topnav"]')
    const sidebar = rect('[data-testid="app-sidebar"]')
    const main = document.querySelector<HTMLElement>('[data-testid="app-scroll"]')
    const root = document.documentElement
    const headerElement = document.querySelector<HTMLElement>('[data-testid="app-header"]')
    const overlineElement = document.querySelector<HTMLElement>('[data-testid="page-section"]')
    const h1 = document.querySelector<HTMLElement>('[data-testid="page-title"]')
    const navItems = [...document.querySelectorAll<HTMLElement>('[data-testid="topnav"] a')].map(
      (link) => {
        const style = getComputedStyle(link)
        const pseudo = after(link)
        return {
          testId: link.getAttribute('data-testid'),
          label: (link.querySelector('span.truncate')?.textContent ?? '').trim(),
          href: link.getAttribute('href'),
          ariaCurrent: link.getAttribute('aria-current'),
          dataActive: link.getAttribute('data-active'),
          weight: style.fontWeight,
          color: style.color,
          afterContent: pseudo.content,
          afterHeight: pseudo.height,
          afterBackground: pseudo.background,
        }
      },
    )
    const h1Pseudo = after(h1)
    const navMarkers = navItems
      .filter((item) => item.dataActive === 'true' && item.ariaCurrent === 'page')
      .map((item) => item.testId ?? '?')
    const h1Current = h1?.getAttribute('aria-current') === 'page'
    const ariaCurrentPage = [...document.querySelectorAll<HTMLElement>('[aria-current="page"]')].map(
      (element) => element.getAttribute('data-testid') ?? element.tagName,
    )
    const headerText = headerElement?.innerText ?? ''
    return {
      viewport: window.innerWidth,
      theme: root.classList.contains('dark') ? 'dark' : 'light',
      documentOverflow: root.scrollWidth - root.clientWidth,
      mainOverflow: main === null ? null : main.scrollWidth - main.clientWidth,
      headerOverflow:
        headerElement === null ? null : headerElement.scrollWidth - headerElement.clientWidth,
      sidebar: sidebar === null ? null : { width: sidebar.width, left: sidebar.left, right: sidebar.right },
      nav:
        nav === null
          ? null
          : {
              left: nav.getBoundingClientRect().left,
              right: nav.getBoundingClientRect().right,
              clientWidth: nav.clientWidth,
              scrollWidth: nav.scrollWidth,
            },
      navItems,
      h1:
        h1 === null
          ? null
          : {
              text: h1.textContent?.trim() ?? null,
              ariaCurrent: h1.getAttribute('aria-current'),
              dataCurrentSection: h1.getAttribute('data-current-section'),
              afterContent: h1Pseudo.content,
              afterHeight: h1Pseudo.height,
            },
      overline:
        overlineElement === null
          ? null
          : {
              text: overlineElement.textContent?.trim() ?? null,
              display: getComputedStyle(overlineElement).display,
            },
      sectionMarkers: {
        nav: navMarkers,
        h1: h1Current,
        count: navMarkers.length + (h1Current ? 1 : 0),
      },
      ariaCurrentPage,
      marks: {
        petlogMark: document.querySelectorAll('[data-testid="petlog-mark"]').length,
        bandBrand: document.querySelectorAll('[data-testid="band-brand"]').length,
        sidebarBrand: document.querySelectorAll('[data-testid="sidebar-brand"]').length,
        wordmark: document.querySelectorAll('[data-testid="petlog-wordmark"]').length,
      },
      pageTitleCount: document.querySelectorAll('[data-testid="page-title"]').length,
      h1Count: document.querySelectorAll('h1').length,
      headerText: headerText.replace(/\s+/gu, ' ').trim(),
      bodyColor: getComputedStyle(document.body).color,
    }
  })
}

function occurrences(text: string, needle: string): number {
  return text.split(new RegExp(needle, 'giu')).length - 1
}

test.describe('@t8 SHELL-01 / SHELL-02 in the browser', () => {
  test('pet route: five sections, one section marker, descriptor overline; household: section in the h1', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    const evidence: Record<string, unknown> = {}

    // ---- pet route: /pets/demo-pet-bella/vaccinations ----------------------
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await page.waitForTimeout(250)
    const pet = await measure(page)
    evidence.petVaccinations = pet

    expect(pet.navItems.map((item) => item.label)).toEqual([
      'Home',
      'Appointments',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    expect(pet.navItems).toHaveLength(5)
    expect(pet.navItems.map((item) => item.href)).toEqual([
      '/',
      `/pets/${BELLA_ID}/appointments`,
      `/pets/${BELLA_ID}/vaccinations`,
      `/pets/${BELLA_ID}/records`,
      `/pets/${BELLA_ID}/journal`,
    ])
    const currentSection = pet.navItems.find((item) => item.dataActive === 'true')
    expect(currentSection?.testId, 'current section is the Vaccinations nav item').toBe(
      'topnav-vaccinations',
    )
    expect(currentSection?.ariaCurrent).toBe('page')
    expect(currentSection?.weight, 'current nav item is 600').toBe('600')
    expect(currentSection?.color, 'current nav item is ink').toBe(pet.bodyColor)
    evidence.currentSectionColour = currentSection?.color ?? null
    evidence.survivorColour =
      pet.navItems.find((item) => item.testId === 'topnav-home')?.color ?? null
    expect(evidence.survivorColour, 'survivors keep the nav-link step').not.toBe(pet.bodyColor)
    expect(currentSection?.afterContent, 'current nav item paints the 2px rule').not.toBe('none')
    expect(currentSection?.afterHeight).toBe('2px')
    expect(currentSection?.afterBackground).toBe('rgb(14, 107, 95)')
    expect(pet.h1?.text).toBe('Bella')
    expect(pet.h1?.ariaCurrent, 'pet h1 is not the marker').toBeNull()
    expect(pet.h1?.dataCurrentSection, 'pet h1 paints no rule').toBeNull()
    expect(pet.overline?.text, 'SHELL-02: descriptor, not the section').toBe(
      'Dog · Golden Retriever mix',
    )
    expect(pet.overline?.display).toBe('block')
    expect(pet.sectionMarkers.nav).toEqual(['topnav-vaccinations'])
    expect(pet.sectionMarkers.count, 'one section marker').toBe(1)
    // Literal total `aria-current` nodes: the pre-existing D1 selected pet row
    // also marks the current page (t7 called this out as the only second node).
    expect(pet.ariaCurrentPage.toSorted(), 'literal aria-current nodes on a pet route').toEqual(
      ['topnav-vaccinations', `sidebar-pet-${BELLA_ID}`].toSorted(),
    )
    // SHELL-02: the section prints once, in the nav; the descriptor once, above the h1.
    expect(occurrences(pet.headerText, 'Vaccinations'), 'section printed once').toBe(1)
    expect(occurrences(pet.headerText, 'Golden Retriever'), 'descriptor printed once').toBe(1)
    expect(occurrences(pet.headerText, 'Bella'), 'pet name printed once in the band').toBe(1)

    await shot(page, 't8-pet-vaccinations-1440-light.png')

    // ---- pet overview: all five, Home marked, h1 pet ------------------------
    await openApp(page, `/pets/${BELLA_ID}`)
    await page.waitForTimeout(250)
    const overview = await measure(page)
    evidence.petOverview = overview
    expect(overview.navItems).toHaveLength(5)
    expect(overview.navItems.find((item) => item.dataActive === 'true')?.testId).toBe('topnav-home')
    expect(overview.h1?.text).toBe('Bella')
    expect(overview.h1?.ariaCurrent).toBeNull()
    expect(overview.overline?.text).toBe('Dog · Golden Retriever mix')
    expect(overview.sectionMarkers.count).toBe(1)

    // ---- household section: section leaves the nav, h1 carries it ----------
    await openApp(page, '/appointments')
    await page.waitForTimeout(250)
    const household = await measure(page)
    evidence.householdAppointments = household
    expect(household.navItems.map((item) => item.label)).toEqual([
      'Home',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    expect(household.navItems).toHaveLength(4)
    expect(household.navItems.every((item) => item.dataActive === null)).toBe(true)
    expect(household.h1?.text).toBe('Appointments')
    expect(household.h1?.ariaCurrent).toBe('page')
    expect(household.h1?.afterContent, 'household h1 paints the 2px rule').not.toBe('none')
    expect(household.sectionMarkers.nav).toEqual([])
    expect(household.sectionMarkers.h1).toBe(true)
    expect(household.sectionMarkers.count).toBe(1)
    expect(household.ariaCurrentPage, 'exactly one aria-current on a household route').toEqual([
      'page-title',
    ])
    await shot(page, 't8-household-appointments-1440-light.png')

    // ---- household home: Home in the h1, absent from the nav ---------------
    await openApp(page, '/')
    await page.waitForTimeout(250)
    const home = await measure(page)
    evidence.householdHome = home
    expect(home.navItems).toHaveLength(4)
    expect(home.navItems.map((item) => item.label)).not.toContain('Home')
    expect(home.h1?.text).toBe('Home')
    expect(home.h1?.ariaCurrent).toBe('page')
    expect(home.sectionMarkers.count).toBe(1)
    expect(home.ariaCurrentPage).toEqual(['page-title'])

    // ---- marks --------------------------------------------------------------
    expect(pet.marks).toEqual({ petlogMark: 1, bandBrand: 0, sidebarBrand: 1, wordmark: 1 })

    writeFileSync(
      path.join(EVIDENCE, 'verify-t8-shell.json'),
      JSON.stringify(evidence, null, 2),
    )
  })
})

test.describe('@t8 HOVER-01', () => {
  test('hover paints ink only; the rule belongs to the current item', async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = {}

    const hoverProbe = async (): Promise<Record<string, unknown>> =>
      page.evaluate(() => {
        const read = (testId: string) => {
          const element = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
          if (element === null) {
            return null
          }
          const style = getComputedStyle(element)
          const pseudo = getComputedStyle(element, '::after')
          return {
            testId,
            weight: style.fontWeight,
            color: style.color,
            afterContent: pseudo.content,
            afterHeight: pseudo.height,
            afterBackground: pseudo.backgroundColor,
          }
        }
        return {
          current: read('topnav-vaccinations'),
          hovered: read('topnav-journal'),
          other: read('topnav-home'),
        }
      })

    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    const before = await hoverProbe()
    await page.getByTestId('topnav-journal').hover()
    await page.waitForTimeout(250)
    const hovered = await hoverProbe()
    evidence.petRoute = { before, hovered }

    const current = hovered.current as { afterContent: string; afterHeight: string; afterBackground: string }
    const journal = hovered.hovered as { afterContent: string; color: string; weight: string }
    expect(current.afterContent, 'current keeps the rule').not.toBe('none')
    expect(current.afterHeight).toBe('2px')
    expect(current.afterBackground).toBe('rgb(14, 107, 95)')
    expect(journal.afterContent, 'hovered non-current paints NO rule').toBe('none')
    expect(journal.color, 'hover is ink').toBe('rgb(27, 26, 24)')
    expect(journal.weight, 'hover does not change weight').toBe('500')
    await shot(page, 't8-hover-1440-light.png')

    await setTheme(page, 'dark')
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await page.getByTestId('topnav-journal').hover()
    await page.waitForTimeout(250)
    const hoveredDark = await hoverProbe()
    const darkForeground = await page.evaluate(() => getComputedStyle(document.body).color)
    evidence.petRouteDark = { ...hoveredDark, foreground: darkForeground }
    expect((hoveredDark.hovered as { afterContent: string }).afterContent).toBe('none')
    expect((hoveredDark.hovered as { color: string }).color, 'dark hover is ink').toBe(
      darkForeground,
    )
    expect((hoveredDark.current as { afterContent: string }).afterContent).not.toBe('none')
    await shot(page, 't8-hover-1440-dark.png')
    await setTheme(page, 'light')

    // Household: the rule is on the h1, hover still paints none.
    await openApp(page, '/appointments')
    await page.getByTestId('topnav-journal').hover()
    await page.waitForTimeout(250)
    const household = await page.evaluate(() => {
      const h1 = document.querySelector<HTMLElement>('[data-testid="page-title"]')
      const link = document.querySelector<HTMLElement>('[data-testid="topnav-journal"]')
      const linkAfter = link === null ? null : getComputedStyle(link, '::after').content
      const h1After = h1 === null ? null : getComputedStyle(h1, '::after').content
      return { h1After, linkAfter }
    })
    evidence.household = household
    expect(household.linkAfter, 'household hover paints no rule').toBe('none')
    expect(household.h1After, 'household rule lives on the h1').not.toBe('none')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t8-hover.json'),
      JSON.stringify(evidence, null, 2),
    )
  })
})

test.describe('@t8 NAV-01', () => {
  test('1024, 248 sidebar, five-link pet route, both badges: nav fits, nothing clipped', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const NOW = todayMorning()
    await page.clock.setFixedTime(NOW)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    // Demo data has no visit today; add one so both attention badges render.
    await writeStore(page, 'appointment', [
      appointmentRow(
        {
          id: 't8-today-visit',
          petId: BELLA_ID,
          scheduledAt: minutesAfter(NOW, 120).toISOString(),
          purpose: 'Today check',
        },
        new Date().toISOString(),
      ),
    ])
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()

    const evidence: Record<string, unknown> = {}
    const measureNav = async () =>
      page.evaluate(() => {
        const nav = document.querySelector<HTMLElement>('[data-testid="topnav"]')
        const header = document.querySelector<HTMLElement>('[data-testid="app-header"]')
        const main = document.querySelector<HTMLElement>('[data-testid="app-scroll"]')
        const root = document.documentElement
        if (nav === null || header === null || main === null) {
          return null
        }
        const navRight = nav.getBoundingClientRect().right
        const links = [...nav.querySelectorAll<HTMLElement>('a')].map((link) => {
          const box = link.getBoundingClientRect()
          return {
            testId: link.getAttribute('data-testid'),
            left: box.left,
            right: box.right,
            width: box.width,
            clipped: box.right > navRight + 0.5,
            ariaCurrent: link.getAttribute('aria-current'),
          }
        })
        return {
          viewport: window.innerWidth,
          theme: root.classList.contains('dark') ? 'dark' : 'light',
          sidebarWidth:
            document.querySelector<HTMLElement>('[data-testid="app-sidebar"]')?.getBoundingClientRect()
              .width ?? null,
          nav: {
            left: nav.getBoundingClientRect().left,
            right: navRight,
            clientWidth: nav.clientWidth,
            scrollWidth: nav.scrollWidth,
            scrollLeft: nav.scrollLeft,
          },
          links,
          clipped: links.filter((link) => link.clipped),
          documentOverflow: root.scrollWidth - root.clientWidth,
          headerOverflow: header.scrollWidth - header.clientWidth,
          mainOverflow: main.scrollWidth - main.clientWidth,
          badges: [...document.querySelectorAll<HTMLElement>('[data-testid^="nav-badge-"]')].map(
            (badge) => ({
              id: badge.getAttribute('data-testid'),
              count: badge.dataset.count ?? null,
            }),
          ),
        }
      })

    await page.setViewportSize({ width: 1024, height: 768 })
    const light = await (async () => {
      await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
      await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
      await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()
      return measureNav()
    })()
    expect(light, 'measurement present').not.toBeNull()
    if (light === null) {
      return
    }
    evidence.light = light
    expect(light.viewport).toBe(1024)
    expect(light.sidebarWidth).toBe(248)
    expect(light.links).toHaveLength(5)
    expect(light.links.map((link) => link.ariaCurrent).filter(Boolean)).toEqual([
      'page',
    ])
    expect(light.badges.map((badge) => badge.id).sort()).toEqual([
      'nav-badge-appointments',
      'nav-badge-vaccinations',
    ])
    expect(light.badges.every((badge) => Number(badge.count) > 0)).toBe(true)
    expect(light.documentOverflow, 'document overflow').toBeLessThanOrEqual(1)
    expect(light.headerOverflow, 'band overflow').toBeLessThanOrEqual(1)
    expect(light.mainOverflow, 'content overflow').toBeLessThanOrEqual(1)
    expect(light.nav.scrollWidth, 'nav fits its box').toBeLessThanOrEqual(light.nav.clientWidth)
    expect(light.clipped, `clipped items: ${JSON.stringify(light.clipped)}`).toEqual([])
    await shot(page, 't8-nav-1024-five-links-both-badges-light.png')

    await setTheme(page, 'dark')
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()
    const dark = await measureNav()
    expect(dark).not.toBeNull()
    if (dark !== null) {
      evidence.dark = dark
      expect(dark.theme).toBe('dark')
      expect(dark.sidebarWidth).toBe(248)
      expect(dark.links).toHaveLength(5)
      expect(dark.nav.scrollWidth).toBeLessThanOrEqual(dark.nav.clientWidth)
      expect(dark.clipped).toEqual([])
      expect(dark.documentOverflow).toBeLessThanOrEqual(1)
    }
    await shot(page, 't8-nav-1024-five-links-both-badges-dark.png')
    await setTheme(page, 'light')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t8-nav-1024.json'),
      JSON.stringify(evidence, null, 2),
    )
  })
})

test.describe('@t8 themes + selected/focused frames', () => {
  test('1440 and 1024 in both themes, selected+focused, one mark', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = {}
    const focusEvidence: Record<string, unknown> = {}

    const captureThemes = async (theme: Theme) => {
      await setTheme(page, theme)
      for (const [width, height] of [
        [1440, 900],
        [1024, 768],
      ] as const) {
        await page.setViewportSize({ width, height })
        await openApp(page, '/')
        await expect(page.getByTestId('dashboard-counters')).toBeVisible()
        const metrics = await measure(page)
        evidence[`${width}-${theme}`] = metrics
        expect(metrics.theme).toBe(theme)
        expect(metrics.pageTitleCount).toBe(1)
        expect(metrics.h1Count).toBe(1)
        expect(metrics.marks).toEqual({
          petlogMark: 1,
          bandBrand: 0,
          sidebarBrand: 1,
          wordmark: 1,
        })
        expect(metrics.sidebar?.width).toBe(width === 1440 ? 280 : 248)
        await shot(page, `t8-home-${width}-${theme}.png`)
        if (width === 1024) {
          await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
          const petAt1024 = await measure(page)
          evidence[`1024-pet-${theme}`] = petAt1024
          expect(petAt1024.navItems).toHaveLength(5)
          expect(petAt1024.sectionMarkers.count).toBe(1)
          await shot(page, `t8-pet-vaccinations-1024-${theme}.png`)
        }
      }
    }

    await captureThemes('light')
    await captureThemes('dark')
    await setTheme(page, 'light')

    // Selected + focused: on the pet route, the current section is focused in
    // the band and the selected pet row is focused in the sidebar.
    await page.setViewportSize({ width: 1440, height: 900 })
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await blur(page)
    const navPresses = await tabTo(page, 'topnav-vaccinations')
    const navFocus = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      if (active === null) {
        return null
      }
      const style = getComputedStyle(active)
      return {
        testId: active.getAttribute('data-testid'),
        ariaCurrent: active.getAttribute('aria-current'),
        dataActive: active.getAttribute('data-active'),
        matchesFocusVisible: active.matches(':focus-visible'),
        outlineStyle: style.outlineStyle,
        boxShadow: style.boxShadow,
        weight: style.fontWeight,
        afterContent: getComputedStyle(active, '::after').content,
        afterHeight: getComputedStyle(active, '::after').height,
      }
    })
    focusEvidence.currentSectionFocus = { presses: navPresses, ...navFocus }
    expect(navFocus?.testId).toBe('topnav-vaccinations')
    expect(navFocus?.ariaCurrent).toBe('page')
    expect(navFocus?.matchesFocusVisible).toBe(true)
    expect(navFocus?.outlineStyle).toBe('none')
    expect(navFocus?.boxShadow, 'focus ring is the accent ring').toContain('rgb(14, 107, 95)')
    expect(navFocus?.afterContent, 'current rule stays while focused').not.toBe('none')
    await shot(page, 't8-focus-current-section-1440-light.png')

    await blur(page)
    const sidebarPresses = await tabTo(page, `sidebar-pet-${BELLA_ID}`)
    const sidebarFocus = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      if (active === null) {
        return null
      }
      const style = getComputedStyle(active)
      const name = active.querySelector('span.truncate')
      return {
        testId: active.getAttribute('data-testid'),
        ariaCurrent: active.getAttribute('aria-current'),
        matchesFocusVisible: active.matches(':focus-visible'),
        outlineStyle: style.outlineStyle,
        boxShadow: style.boxShadow,
        nameWeight: name === null ? null : getComputedStyle(name).fontWeight,
        backgroundColor: style.backgroundColor,
      }
    })
    focusEvidence.selectedSidebarFocus = { presses: sidebarPresses, ...sidebarFocus }
    expect(sidebarFocus?.testId).toBe(`sidebar-pet-${BELLA_ID}`)
    expect(sidebarFocus?.ariaCurrent).toBe('page')
    expect(sidebarFocus?.matchesFocusVisible).toBe(true)
    expect(sidebarFocus?.boxShadow).toContain('rgb(14, 107, 95)')
    expect(sidebarFocus?.backgroundColor, 'no fill').toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
    await shot(page, 't8-focus-selected-sidebar-1440-light.png')

    await setTheme(page, 'dark')
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await blur(page)
    await tabTo(page, 'topnav-vaccinations')
    await shot(page, 't8-focus-current-section-1440-dark.png')
    await blur(page)
    await tabTo(page, `sidebar-pet-${BELLA_ID}`)
    await shot(page, 't8-focus-selected-sidebar-1440-dark.png')
    focusEvidence.dark = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      if (active === null) {
        return null
      }
      const style = getComputedStyle(active)
      return {
        testId: active.getAttribute('data-testid'),
        boxShadow: style.boxShadow,
        outlineStyle: style.outlineStyle,
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      }
    })
    expect(
      (focusEvidence.dark as { boxShadow: string } | null)?.boxShadow,
      'dark focus ring is the accent ring',
    ).toContain('rgb(87, 199, 182)')
    await setTheme(page, 'light')

    // The single mark survives the rail too.
    await page.setViewportSize({ width: 900, height: 800 })
    await openApp(page, '/')
    const rail = await measure(page)
    evidence.rail900 = rail
    expect(rail.marks).toEqual({ petlogMark: 1, bandBrand: 0, sidebarBrand: 1, wordmark: 0 })

    writeFileSync(
      path.join(EVIDENCE, 'verify-t8-visual.json'),
      JSON.stringify(evidence, null, 2),
    )
    writeFileSync(
      path.join(EVIDENCE, 'verify-t8-focus.json'),
      JSON.stringify(focusEvidence, null, 2),
    )
  })
})

test.describe('@t8 page-title contract', () => {
  test('one page-title, one h1, old strings, marker rule on all 13 routes', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    const routes: readonly {
      path: string
      title: string
      overline: string
      navCount: number
      navCurrent: string | null
      h1Current: boolean
      h1Rule: boolean
    }[] = [
      { path: '/', title: 'Home', overline: 'Household · 6 pets', navCount: 4, navCurrent: null, h1Current: true, h1Rule: true },
      { path: '/pets', title: 'All pets', overline: 'Household · 6 pets', navCount: 5, navCurrent: null, h1Current: true, h1Rule: false },
      { path: `/pets/${BELLA_ID}`, title: 'Bella', overline: 'Dog · Golden Retriever mix', navCount: 5, navCurrent: 'topnav-home', h1Current: false, h1Rule: false },
      { path: `/pets/${BELLA_ID}/appointments`, title: 'Bella', overline: 'Dog · Golden Retriever mix', navCount: 5, navCurrent: 'topnav-appointments', h1Current: false, h1Rule: false },
      { path: `/pets/${BELLA_ID}/vaccinations`, title: 'Bella', overline: 'Dog · Golden Retriever mix', navCount: 5, navCurrent: 'topnav-vaccinations', h1Current: false, h1Rule: false },
      { path: `/pets/${BELLA_ID}/records`, title: 'Bella', overline: 'Dog · Golden Retriever mix', navCount: 5, navCurrent: 'topnav-records', h1Current: false, h1Rule: false },
      { path: `/pets/${BELLA_ID}/journal`, title: 'Bella', overline: 'Dog · Golden Retriever mix', navCount: 5, navCurrent: 'topnav-journal', h1Current: false, h1Rule: false },
      { path: '/appointments', title: 'Appointments', overline: 'Household · 6 pets', navCount: 4, navCurrent: null, h1Current: true, h1Rule: true },
      { path: '/vaccinations', title: 'Vaccinations', overline: 'Household · 6 pets', navCount: 4, navCurrent: null, h1Current: true, h1Rule: true },
      { path: '/records', title: 'Health Records', overline: 'Household · 6 pets', navCount: 4, navCurrent: null, h1Current: true, h1Rule: true },
      { path: '/journal', title: 'Journal', overline: 'Household · 6 pets', navCount: 4, navCurrent: null, h1Current: true, h1Rule: true },
      { path: '/profile', title: 'Profile', overline: 'Household · 6 pets', navCount: 5, navCurrent: null, h1Current: true, h1Rule: false },
      { path: '/settings', title: 'Page not found', overline: '404', navCount: 5, navCurrent: null, h1Current: true, h1Rule: false },
    ]

    const rows: Record<string, unknown>[] = []
    for (const route of routes) {
      await openApp(page, route.path)
      const metrics = await measure(page)
      expect(metrics.pageTitleCount, `${route.path}: page-title count`).toBe(1)
      expect(metrics.h1Count, `${route.path}: h1 count`).toBe(1)
      expect(metrics.h1?.text, `${route.path}: title string`).toBe(route.title)
      expect(metrics.overline?.text, `${route.path}: overline`).toBe(route.overline)
      expect(metrics.navItems.length, `${route.path}: nav link count`).toBe(route.navCount)
      expect(metrics.sectionMarkers.count, `${route.path}: one section marker`).toBe(1)
      expect(metrics.h1?.ariaCurrent === 'page', `${route.path}: h1 marker`).toBe(route.h1Current)
      const navCurrent = metrics.navItems.find((item) => item.dataActive === 'true')?.testId ?? null
      expect(navCurrent, `${route.path}: nav marker`).toBe(route.navCurrent)
      if (route.h1Rule) {
        expect(metrics.h1?.afterContent, `${route.path}: h1 rule`).not.toBe('none')
      } else {
        expect(metrics.h1?.afterContent, `${route.path}: no h1 rule`).toBe('none')
      }
      rows.push({
        path: route.path,
        title: metrics.h1?.text,
        overline: metrics.overline?.text,
        navCount: metrics.navItems.length,
        navCurrent,
        h1Current: metrics.h1?.ariaCurrent === 'page',
        sectionMarkers: metrics.sectionMarkers.count,
        ariaCurrentPage: metrics.ariaCurrentPage,
        marks: metrics.marks,
        headerText: metrics.headerText,
      })
    }

    writeFileSync(path.join(EVIDENCE, 'verify-t8-titles.json'), JSON.stringify(rows, null, 2))
  })
})
