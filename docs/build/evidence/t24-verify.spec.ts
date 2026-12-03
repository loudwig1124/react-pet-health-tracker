/**
 * TEMPORARY final-verification harness for task t24 (frozen shell delivery
 * candidate). Run once with `--grep @t24` against the fresh preview build, then
 * removed; the PNGs and JSON stay under docs/build/. It drives the shipped
 * product end to end in both themes and captures the delivery evidence set.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { openApp, readStore } from './support/app'
import { expect, test } from './support/fixtures'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

const BELLA_ID = 'demo-pet-bella'
type Theme = 'light' | 'dark'

interface Frame {
  file: string
  width: number
  height: number
  state: string
  theme: Theme
}
const frames: Frame[] = []

function pngSize(file: string): { width: number; height: number } {
  const buffer = readFileSync(file)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

async function shot(page: Page, file: string, state: string, theme: Theme): Promise<void> {
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })
  const size = pngSize(path.join(SHOTS, file))
  frames.push({ file, width: size.width, height: size.height, state, theme })
}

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
  await page.waitForTimeout(250)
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

interface BandFacts {
  path: string
  theme: string
  viewport: number
  nav: {
    links: {
      testId: string | null
      label: string
      href: string | null
      ariaCurrent: string | null
      weight: string
      fontSize: string
      hasDot: boolean
      svgCount: number
    }[]
    current: string | null
    currentCount: number
    svgCount: number
    clientWidth: number
    scrollWidth: number
    lastLinkRight: number | null
    actionsLeft: number | null
    clipped: string[]
  }
  sidebar: { width: number; state: string | null; current: string[] }
  overline: {
    text: string | null
    dataBreadcrumb: string | null
    display: string
    linkCount: number
    householdLink: {
      href: string | null
      ariaLabel: string | null
      text: string
      fontSize: string
    } | null
    separatorDisplay: string | null
    petNameDisplay: string | null
  } | null
  pageTitle: {
    text: string | null
    ariaCurrent: string | null
    width: number
    height: number
    h1Count: number
  } | null
  marks: { petlogMark: number; bandBrand: number }
  headerHeadingCount: number
  documentOverflow: number
  headerOverflow: number | null
  mainOverflow: number | null
  badges: { id: string | null; count: string | null; visible: boolean }[]
}

async function measureBand(page: Page): Promise<BandFacts> {
  return page.evaluate(() => {
    const nav = document.querySelector<HTMLElement>('[data-testid="topnav"]')
    const sidebar = document.querySelector<HTMLElement>('[data-testid="app-sidebar"]')
    const header = document.querySelector<HTMLElement>('[data-testid="app-header"]')
    const main = document.querySelector<HTMLElement>('[data-testid="app-scroll"]')
    const overline = document.querySelector<HTMLElement>('[data-testid="page-section"]')
    const h1 = document.querySelector<HTMLElement>('[data-testid="page-title"]')
    const navRight = nav?.getBoundingClientRect().right ?? 0
    const links = [...(nav?.querySelectorAll<HTMLAnchorElement>('a') ?? [])].map((link) => {
      const style = getComputedStyle(link)
      const box = link.getBoundingClientRect()
      return {
        testId: link.getAttribute('data-testid'),
        label: (link.querySelector('span.truncate')?.textContent ?? '').trim(),
        href: link.getAttribute('href'),
        ariaCurrent: link.getAttribute('aria-current'),
        weight: style.fontWeight,
        fontSize: style.fontSize,
        hasDot: [...link.querySelectorAll('span')].some((span) =>
          span.classList.contains('bg-primary'),
        ),
        svgCount: link.querySelectorAll('svg').length,
        right: box.right,
        clipped: box.right > navRight + 0.5,
      }
    })
    const householdLink = overline?.querySelector('a') ?? null
    const separator = overline?.querySelector('.app-breadcrumb-separator')
    const petName = overline?.querySelector('.app-breadcrumb-pet')
    const h1Rect = h1?.getBoundingClientRect()
    const actions = document.querySelector<HTMLElement>('[data-testid="band-actions"]')
    return {
      path: window.location.pathname,
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      viewport: window.innerWidth,
      nav: {
        links: links.map(({ clipped: _clipped, right: _right, ...rest }) => rest),
        current: links.find((link) => link.ariaCurrent === 'page')?.testId ?? null,
        currentCount: links.filter((link) => link.ariaCurrent === 'page').length,
        svgCount: nav?.querySelectorAll('svg').length ?? 0,
        clientWidth: nav?.clientWidth ?? 0,
        scrollWidth: nav?.scrollWidth ?? 0,
        lastLinkRight: links.length === 0 ? null : links[links.length - 1]!.right,
        actionsLeft: actions?.getBoundingClientRect().left ?? null,
        clipped: links.filter((link) => link.clipped).map((link) => link.testId ?? '?'),
      },
      sidebar: {
        width: sidebar?.getBoundingClientRect().width ?? 0,
        state: sidebar?.getAttribute('data-state') ?? null,
        current: [...(sidebar?.querySelectorAll<HTMLElement>('[aria-current="page"]') ?? [])].map(
          (element) => element.getAttribute('data-testid') ?? '?',
        ),
      },
      overline:
        overline === null
          ? null
          : {
              text: overline.textContent?.trim() ?? null,
              dataBreadcrumb: overline.getAttribute('data-breadcrumb'),
              display: getComputedStyle(overline).display,
              linkCount: overline.querySelectorAll('a').length,
              householdLink:
                householdLink === null
                  ? null
                  : {
                      href: householdLink.getAttribute('href'),
                      ariaLabel: householdLink.getAttribute('aria-label'),
                      text: (householdLink.textContent ?? '').trim(),
                      fontSize: getComputedStyle(householdLink).fontSize,
                    },
              separatorDisplay:
                separator === null ? null : getComputedStyle(separator).display,
              petNameDisplay: petName === null ? null : getComputedStyle(petName).display,
            },
      pageTitle:
        h1 === null
          ? null
          : {
              text: h1.textContent?.trim() ?? null,
              ariaCurrent: h1.getAttribute('aria-current'),
              width: h1Rect?.width ?? 0,
              height: h1Rect?.height ?? 0,
              h1Count: document.querySelectorAll('h1').length,
            },
      marks: {
        petlogMark: document.querySelectorAll('[data-testid="petlog-mark"]').length,
        bandBrand: document.querySelectorAll('[data-testid="band-brand"]').length,
      },
      headerHeadingCount: header?.querySelectorAll('h1,h2,h3,h4,h5,h6').length ?? 0,
      documentOverflow:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
      headerOverflow: header === null ? null : header.scrollWidth - header.clientWidth,
      mainOverflow: main === null ? null : main.scrollWidth - main.clientWidth,
      badges: [...document.querySelectorAll<HTMLElement>('[data-testid^="nav-badge-"]')].map(
        (badge) => ({
          id: badge.getAttribute('data-testid'),
          count: badge.dataset.count ?? null,
          visible: badge.offsetParent !== null,
        }),
      ),
    }
  })
}

/** Home's chart/label treatment: solid fills, heavy-month annotation, overline caps. */
async function forecastFacts(page: Page) {
  return page.evaluate(() => {
    const card = document.querySelector<HTMLElement>('[data-testid="due-forecast"]')
    const bars = [...document.querySelectorAll<SVGGElement>('[data-testid^="forecast-bar-"]')].map(
      (group) => {
        const value = Number(group.dataset.value ?? '0')
        const path = group.querySelector('path')
        const style = path === null ? null : getComputedStyle(path)
        return {
          id: group.getAttribute('data-testid'),
          value,
          fillAttr: path?.getAttribute('fill') ?? null,
          fillOpacityAttr: path?.getAttribute('fill-opacity') ?? null,
          strokeDasharray: path?.getAttribute('stroke-dasharray') ?? null,
          computedFill: style?.fill ?? null,
          computedFillOpacity: style?.fillOpacity ?? null,
          computedOpacity: style?.opacity ?? null,
        }
      },
    )
    const labels = ['counter-pets', 'counter-overdue', 'counter-due-soon', 'counter-visits'].map(
      (id) => {
        const element = document.querySelector<HTMLElement>(`[data-testid="${id}-label"]`)
        if (element === null) {
          return null
        }
        const style = getComputedStyle(element)
        return {
          id,
          text: (element.innerText ?? '').trim(),
          textContent: (element.textContent ?? '').trim(),
          transform: style.textTransform,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          letterSpacing: style.letterSpacing,
          color: style.color,
        }
      },
    )
    return {
      barCount: bars.length,
      bars,
      legendText: (card?.innerText ?? '').replace(/\s+/gu, ' ').trim(),
      hasHeavyMonth: /is the heavy month/u.test(card?.innerText ?? ''),
      hasMonthsAheadLegend: /months ahead/u.test(card?.innerText ?? ''),
      labels,
    }
  })
}

async function openPalette(page: Page): Promise<void> {
  await page.getByTestId('header-search').click()
  await expect(page.getByTestId('command-palette')).toBeVisible()
  await expect(page.getByTestId('command-input')).toBeFocused()
  await page.waitForTimeout(250)
}

async function paletteFacts(page: Page) {
  return page.evaluate(() => {
    const input = document.querySelector<HTMLElement>('[data-testid="command-input"]')
    const wrapper = input?.parentElement ?? null
    const glyph = wrapper?.querySelector('svg') ?? null
    const style = input === null ? null : getComputedStyle(input)
    const boxShadow = style?.boxShadow ?? 'none'
    const spreads = [...boxShadow.matchAll(/0px 0px 0px (\d+(?:\.\d+)?)px/gu)].map((match) =>
      Number(match[1]),
    )
    return {
      focused: document.activeElement === input,
      boxShadow,
      maxRingSpread: spreads.length === 0 ? 0 : Math.max(...spreads),
      outlineStyle: style?.outlineStyle ?? null,
      glyphColour: glyph === null ? null : getComputedStyle(glyph).color,
      paletteText: (
        document.querySelector<HTMLElement>('[data-testid="command-palette"]')?.innerText ?? ''
      ).replace(/\s+/gu, ' ').trim(),
    }
  })
}

async function checkPalette(page: Page, theme: Theme, evidence: Record<string, unknown>) {
  await openPalette(page)
  const facts = await paletteFacts(page)
  expect(facts.focused, 'palette input is auto-focused').toBe(true)
  expect(facts.maxRingSpread, 'no accent ring on the palette input').toBe(0)
  expect(facts.outlineStyle).toBe('none')
  expect(facts.glyphColour, 'glyph tint on focus').toBe(
    theme === 'light' ? 'rgb(14, 107, 95)' : 'rgb(87, 199, 182)',
  )
  await page.getByTestId('command-input').fill('Health records')
  await page.waitForTimeout(250)
  const text = await page
    .getByTestId('command-palette')
    .evaluate((element) => (element as HTMLElement).innerText.replace(/\s+/gu, ' ').trim())
  expect(text, 'corrected records copy').toContain('Clinical notes you can correct or delete')
  await shot(page, `t24-palette-1440-${theme}.png`, 'palette', theme)
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('command-palette')).toHaveCount(0)
  evidence.palette = { ...facts, recordsCopyVisible: true }
}

async function checkManage(page: Page, evidence: Record<string, unknown>) {
  await openApp(page, '/vaccinations')
  await expect(page.getByTestId('vaccinations-table')).toBeVisible()
  const rows = page.locator('[data-testid^="vaccination-row-"]')
  const rowCount = await rows.count()
  expect(rowCount, 'demo doses render rows').toBeGreaterThan(0)
  for (let index = 0; index < rowCount; index += 1) {
    await expect(rows.nth(index).locator('[data-testid^="vaccination-manage-"]')).toHaveCount(1)
    await expect(rows.nth(index).locator('[data-testid^="vaccination-edit-"]')).toHaveCount(0)
    await expect(rows.nth(index).locator('[data-testid^="vaccination-add-dose-"]')).toHaveCount(0)
  }
  const alignment = await page.evaluate(() => {
    const table = document.querySelector<HTMLElement>('[data-testid="vaccinations-table"]')
    if (table === null) {
      return null
    }
    const container = table.closest<HTMLElement>('[data-slot="table-container"]')
    if (container !== null) {
      container.scrollLeft = container.scrollWidth
    }
    const header = table.querySelector<HTMLElement>('thead tr th:last-child')
    const manage = table.querySelector<HTMLElement>('tbody tr [data-testid^="vaccination-manage-"]')
    const cell = manage?.closest<HTMLElement>('td') ?? null
    if (header === null || manage === null || cell === null) {
      return null
    }
    const padding = (element: HTMLElement): number =>
      Number.parseFloat(getComputedStyle(element).paddingRight)
    return {
      headerContentRight: header.getBoundingClientRect().right - padding(header),
      cellContentRight: cell.getBoundingClientRect().right - padding(cell),
      manageRight: manage.getBoundingClientRect().right,
      manageHeight: manage.getBoundingClientRect().height,
    }
  })
  expect(alignment, 'manage alignment present').not.toBeNull()
  if (alignment === null) {
    return
  }
  expect(Math.abs(alignment.manageRight - alignment.headerContentRight)).toBeLessThanOrEqual(1)
  expect(Math.abs(alignment.manageRight - alignment.cellContentRight)).toBeLessThanOrEqual(1)
  expect(Math.abs(alignment.manageHeight - 28)).toBeLessThanOrEqual(1)

  const manage = page.locator('[data-testid^="vaccination-manage-"]').first()
  const manageId = (await manage.getAttribute('data-testid')) ?? ''
  await shot(page, 't24-manage-1440-light.png', 'manage', 'light')
  await manage.click()
  const actions = page.getByTestId('vaccination-actions-dialog')
  await expect(actions).toBeVisible()
  await expect(page.getByTestId(`vaccination-manage-edit-${manageId.replace('vaccination-manage-', '')}`)).toBeVisible()
  await expect(page.getByTestId(`vaccination-manage-add-${manageId.replace('vaccination-manage-', '')}`)).toBeVisible()
  await page.getByTestId(`vaccination-manage-edit-${manageId.replace('vaccination-manage-', '')}`).click()
  await expect(page.getByTestId('vaccination-form')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('vaccination-form')).toHaveCount(0)
  await manage.click()
  await page.getByTestId(`vaccination-manage-add-${manageId.replace('vaccination-manage-', '')}`).click()
  await expect(page.getByTestId('vaccination-form')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('vaccination-form')).toHaveCount(0)
  evidence.manage = { rowCount, alignment, editAndAddReachForms: true }
}

async function expectNoCaret(page: Page): Promise<void> {
  const caret = await page.evaluate(() => {
    const nav = document.querySelector('[data-testid="topnav"]')
    const firstSlot = nav?.querySelector('a')
    return {
      navSvgCount: nav?.querySelectorAll('svg').length ?? 0,
      firstSlotSvgCount: firstSlot?.querySelectorAll('svg').length ?? 0,
      backLabels: document.querySelectorAll('[aria-label^="Back to"]').length,
      backTitles: document.querySelectorAll('[title^="Back to"]').length,
      bodyHasBackTo: /Back to /u.test(document.body.innerText),
      firstSlotAriaLabel: firstSlot?.getAttribute('aria-label'),
      firstSlotTitle: firstSlot?.getAttribute('title'),
    }
  })
  expect(caret.navSvgCount, 'nav 02 has no icons').toBe(0)
  expect(caret.firstSlotSvgCount, 'no chevron in the first slot').toBe(0)
  expect(caret.backLabels).toBe(0)
  expect(caret.backTitles).toBe(0)
  expect(caret.bodyHasBackTo).toBe(false)
  expect(caret.firstSlotAriaLabel).toBeNull()
  expect(caret.firstSlotTitle).toBeNull()
}

const TITLES: readonly { path: string; title: string }[] = [
  { path: '/', title: 'Home' },
  { path: '/pets', title: 'All pets' },
  { path: `/pets/${BELLA_ID}`, title: 'Bella' },
  { path: `/pets/${BELLA_ID}/appointments`, title: 'Bella' },
  { path: `/pets/${BELLA_ID}/vaccinations`, title: 'Bella' },
  { path: `/pets/${BELLA_ID}/records`, title: 'Bella' },
  { path: `/pets/${BELLA_ID}/journal`, title: 'Bella' },
  { path: '/appointments', title: 'Appointments' },
  { path: '/vaccinations', title: 'Vaccinations' },
  { path: '/records', title: 'Health Records' },
  { path: '/journal', title: 'Journal' },
  { path: '/profile', title: 'Profile' },
  { path: '/settings', title: 'Page not found' },
  { path: '/pets/ghost-pet', title: 'Pet not found' },
]

test.describe('@t24 frozen shell', () => {
  test('1440 light: band, About, breadcrumb, palette, Manage, Home, page-title strings', async ({
    page,
  }) => {
    test.setTimeout(300_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = { theme: 'light' }

    // ---- `/` -------------------------------------------------------------
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    const home = await measureBand(page)
    evidence.home = home
    expect(home.nav.links.map((link) => link.label)).toEqual([
      'Home',
      'Appointments',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    expect(home.nav.current).toBe('topnav-home')
    expect(home.nav.currentCount).toBe(1)
    expect(home.nav.links[0]?.weight).toBe('700')
    expect(home.nav.links[0]?.fontSize).toBe('16px')
    expect(home.nav.links[0]?.hasDot).toBe(true)
    expect(home.nav.svgCount, 'nav 02: no icons').toBe(0)
    expect(home.overline?.text).toBe('Household · 6 pets')
    expect(home.overline?.linkCount).toBe(0)
    expect(home.pageTitle?.text).toBe('Home')
    expect(home.pageTitle?.ariaCurrent).toBeNull()
    expect(home.pageTitle?.width).toBeLessThanOrEqual(2)
    expect(home.pageTitle?.height).toBeLessThanOrEqual(2)
    expect(home.headerHeadingCount, 'the band has one sr-only h1 and no visible heading').toBe(1)
    expect(home.marks).toEqual({ petlogMark: 1, bandBrand: 0 })
    const forecast = await forecastFacts(page)
    evidence.forecast = forecast
    expect(forecast.barCount).toBe(7)
    const positives = forecast.bars.filter((bar) => bar.value > 0)
    expect(positives.length, 'demo has positive forecast buckets').toBeGreaterThan(0)
    for (const bar of positives) {
      expect(bar.fillOpacityAttr, `${bar.id}: no fill-opacity attribute`).toBeNull()
      expect(bar.strokeDasharray, `${bar.id}: solid bar, not the zero marker`).toBeNull()
      expect(bar.computedFillOpacity, `${bar.id}: fill is opaque`).toBe('1')
      expect(bar.computedOpacity).toBe('1')
      expect(bar.fillAttr).toMatch(/var\(--(status-overdue|status-due-soon|brand-accent)\)/u)
      expect(bar.computedFill).toMatch(/rgb\(/u)
    }
    for (const bar of forecast.bars.filter((row) => row.value === 0)) {
      expect(bar.fillAttr, `${bar.id}: approved dashed zero marker`).toBe('none')
      expect(bar.strokeDasharray).toBe('2 3')
    }
    expect(forecast.hasHeavyMonth, 'heavy month annotated').toBe(true)
    expect(forecast.hasMonthsAheadLegend, 'legend names the accent').toBe(true)
    for (const label of forecast.labels) {
      expect(label, 'KPI label exists').not.toBeNull()
      if (label === null) {
        continue
      }
      expect(label.transform, `${label.id}: uppercase`).toBe('uppercase')
      expect(label.fontSize, `${label.id}: overline 11px`).toBe('11px')
      expect(label.fontWeight, `${label.id}: overline 700`).toBe('700')
      expect(label.text, `${label.id}: rendered caps`).toBe(label.textContent.toUpperCase())
      expect(label.color).toBe('rgb(107, 102, 96)')
    }
    await shot(page, 't24-home-1440-light.png', 'home', 'light')

    // ---- `/pets/<id>` ----------------------------------------------------
    await openApp(page, `/pets/${BELLA_ID}`)
    await expect(page.getByTestId('pet-about')).toBeVisible()
    const petHome = await measureBand(page)
    evidence.petHome = petHome
    expect(petHome.nav.current).toBe('topnav-home')
    expect(petHome.nav.links[0]?.label).toBe('Overview')
    expect(petHome.nav.currentCount).toBe(1)
    expect(petHome.nav.links[0]?.weight).toBe('700')
    expect(petHome.nav.links[0]?.hasDot).toBe(true)
    expect(petHome.sidebar.current).toEqual([`sidebar-pet-${BELLA_ID}`])
    expect(petHome.overline?.text?.replace(/\s+/gu, '')).toBe('Household›Bella')
    expect(petHome.overline?.householdLink?.href).toBe('/')
    expect(petHome.overline?.householdLink?.ariaLabel).toBe('Household home')
    const about = await page.evaluate(() => ({
      species: document.querySelector('[data-testid="about-row-species"]')?.textContent?.trim(),
      breed: document.querySelector('[data-testid="about-row-breed"]')?.textContent?.trim(),
      headerText: document
        .querySelector('[data-testid="app-header"]')
        ?.innerText.replace(/\s+/gu, ' ')
        .trim(),
      aboutText: document
        .querySelector('[data-testid="pet-about"]')
        ?.innerText.replace(/\s+/gu, ' ')
        .trim(),
    }))
    evidence.about = about
    expect(about.species).toContain('Dog')
    expect(about.breed).toContain('Golden Retriever mix')
    expect(about.aboutText).toContain('Species')
    expect(about.aboutText).toContain('Breed')
    expect(about.headerText, 'band does not repeat the descriptor').not.toContain('Golden Retriever')
    await expectNoCaret(page)
    await page.getByTestId('topnav-home').click()
    await page.waitForTimeout(200)
    expect(new URL(page.url()).pathname).toBe(`/pets/${BELLA_ID}`)
    await shot(page, 't24-pet-home-1440-light.png', 'pet-home', 'light')

    // ---- `/pets/<id>/<section>` ------------------------------------------
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    const petSection = await measureBand(page)
    evidence.petSection = petSection
    expect(petSection.nav.current).toBe('topnav-vaccinations')
    expect(petSection.nav.currentCount).toBe(1)
    expect(petSection.nav.links[0]?.label).toBe('Overview')
    expect(petSection.nav.links[0]?.ariaCurrent ?? null).toBeNull()
    expect(petSection.nav.links[0]?.weight).toBe('500')
    expect(petSection.overline?.householdLink?.href).toBe('/')
    await shot(page, 't24-pet-section-1440-light.png', 'pet-section', 'light')

    // breadcrumb leaves the pet
    await page.getByRole('link', { name: 'Household home' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')

    // ---- palette ----------------------------------------------------------
    await checkPalette(page, 'light', evidence)

    // ---- Manage row actions ----------------------------------------------
    await checkManage(page, evidence)

    // ---- skip link + one focus style + selected/focused frames -----------
    await openApp(page, '/')
    await blur(page)
    await page.keyboard.press('Tab')
    expect(
      await page.evaluate(
        () => (document.activeElement as HTMLElement | null)?.getAttribute('data-testid') ?? null,
      ),
      'skip link is first',
    ).toBe('skip-link')
    await page.keyboard.press('Enter')
    expect(
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.id ?? null),
      'skip link reaches main',
    ).toBe('main-content')

    await openApp(page, `/pets/${BELLA_ID}`)
    await blur(page)
    await tabTo(page, 'topnav-home')
    const navFocus = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      if (active === null) {
        return null
      }
      const style = getComputedStyle(active)
      return {
        boxShadow: style.boxShadow,
        outlineStyle: style.outlineStyle,
        focusVisible: active.matches(':focus-visible'),
      }
    })
    expect(navFocus?.focusVisible).toBe(true)
    expect(navFocus?.outlineStyle).toBe('none')
    expect(navFocus?.boxShadow).toContain('rgb(14, 107, 95)')
    await shot(page, 't24-focus-current-1440-light.png', 'focus-current', 'light')

    await blur(page)
    await tabTo(page, `sidebar-pet-${BELLA_ID}`)
    const rowFocus = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      if (active === null) {
        return null
      }
      const style = getComputedStyle(active)
      const name = active.querySelector('span.truncate')
      return {
        boxShadow: style.boxShadow,
        outlineStyle: style.outlineStyle,
        focusVisible: active.matches(':focus-visible'),
        nameWeight: name === null ? null : getComputedStyle(name).fontWeight,
        backgroundColor: style.backgroundColor,
      }
    })
    expect(rowFocus?.focusVisible).toBe(true)
    expect(rowFocus?.outlineStyle).toBe('none')
    expect(rowFocus?.boxShadow).toContain('rgb(14, 107, 95)')
    expect(rowFocus?.nameWeight).toBe('700')
    expect(rowFocus?.backgroundColor).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
    await shot(page, 't24-focus-selected-sidebar-1440-light.png', 'focus-sidebar', 'light')
    evidence.focus = { navFocus, rowFocus }

    // ---- page-title: sr-only and every old string -------------------------
    const titles: Record<string, unknown>[] = []
    for (const route of TITLES) {
      await openApp(page, route.path)
      const facts = await page.evaluate(() => {
        const h1 = document.querySelector<HTMLElement>('[data-testid="page-title"]')
        const rect = h1?.getBoundingClientRect()
        return {
          text: h1?.textContent?.trim() ?? null,
          ariaCurrent: h1?.getAttribute('aria-current'),
          width: rect?.width ?? 0,
          height: rect?.height ?? 0,
          pageTitleCount: document.querySelectorAll('[data-testid="page-title"]').length,
          h1Count: document.querySelectorAll('h1').length,
        }
      })
      expect(facts.pageTitleCount, `${route.path}: one page-title`).toBe(1)
      expect(facts.h1Count, `${route.path}: one h1`).toBe(1)
      expect(facts.text, `${route.path}: title string`).toBe(route.title)
      expect(facts.width, `${route.path}: sr-only width`).toBeLessThanOrEqual(2)
      expect(facts.height, `${route.path}: sr-only height`).toBeLessThanOrEqual(2)
      expect(facts.ariaCurrent, `${route.path}: h1 is not aria-current`).toBeNull()
      titles.push({ path: route.path, ...facts })
    }
    evidence.titles = titles

    writeFileSync(path.join(EVIDENCE, 'verify-t24-light.json'), JSON.stringify(evidence, null, 2))
  })

  test('1440 dark: the same shipped surfaces, palette and focus states', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await setTheme(page, 'dark')
    const evidence: Record<string, unknown> = { theme: 'dark' }

    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    const home = await measureBand(page)
    evidence.home = home
    expect(home.theme).toBe('dark')
    expect(home.nav.current).toBe('topnav-home')
    expect(home.nav.links[0]?.weight).toBe('700')
    expect(home.nav.links[0]?.hasDot).toBe(true)
    expect(home.overline?.text).toBe('Household · 6 pets')
    const forecast = await forecastFacts(page)
    evidence.forecast = forecast
    expect(forecast.barCount).toBe(7)
    for (const bar of forecast.bars.filter((row) => row.value > 0)) {
      expect(bar.fillOpacityAttr).toBeNull()
      expect(bar.computedFillOpacity).toBe('1')
      expect(bar.fillAttr).toMatch(/var\(--(status-overdue|status-due-soon|brand-accent)\)/u)
    }
    for (const label of forecast.labels) {
      expect(label?.transform).toBe('uppercase')
      expect(label?.color).toBe('rgb(169, 163, 155)')
    }
    await shot(page, 't24-home-1440-dark.png', 'home', 'dark')
    await checkPalette(page, 'dark', evidence)

    await openApp(page, `/pets/${BELLA_ID}`)
    const petHome = await measureBand(page)
    evidence.petHome = petHome
    expect(petHome.nav.current).toBe('topnav-home')
    expect(petHome.nav.links[0]?.label).toBe('Overview')
    const about = await page.evaluate(() => ({
      species: document.querySelector('[data-testid="about-row-species"]')?.textContent?.trim(),
      breed: document.querySelector('[data-testid="about-row-breed"]')?.textContent?.trim(),
    }))
    expect(about.species).toContain('Dog')
    expect(about.breed).toContain('Golden Retriever mix')
    await shot(page, 't24-pet-home-1440-dark.png', 'pet-home', 'dark')

    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    const petSection = await measureBand(page)
    evidence.petSection = petSection
    expect(petSection.nav.current).toBe('topnav-vaccinations')
    await shot(page, 't24-pet-section-1440-dark.png', 'pet-section', 'dark')

    // dark focus frames
    await openApp(page, `/pets/${BELLA_ID}`)
    await blur(page)
    await tabTo(page, 'topnav-home')
    const darkNavFocus = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null
      return active === null
        ? null
        : {
            boxShadow: getComputedStyle(active).boxShadow,
            outlineStyle: getComputedStyle(active).outlineStyle,
          }
    })
    expect(darkNavFocus?.boxShadow).toContain('rgb(87, 199, 182)')
    expect(darkNavFocus?.outlineStyle).toBe('none')
    await shot(page, 't24-focus-current-1440-dark.png', 'focus-current', 'dark')
    await blur(page)
    await tabTo(page, `sidebar-pet-${BELLA_ID}`)
    await shot(page, 't24-focus-selected-sidebar-1440-dark.png', 'focus-sidebar', 'dark')
    evidence.focus = { darkNavFocus }

    writeFileSync(path.join(EVIDENCE, 'verify-t24-dark.json'), JSON.stringify(evidence, null, 2))
  })

  test('1280 + 1024: both badges, nav fit, no clipping, degraded breadcrumb', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    // Use the demo's own upcoming visit day so both badges come from demo rows.
    const appointments = await readStore<{ scheduledAt: string; status: string }>(
      page,
      'appointment',
    )
    const upcoming = appointments
      .filter((row) => row.status === 'scheduled')
      .map((row) => row.scheduledAt)
      .sort()
    const visitDay = upcoming[0]
    expect(visitDay, 'demo has an upcoming visit').toBeDefined()
    await page.clock.setFixedTime(new Date(visitDay as string))
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()

    const evidence: Record<string, unknown> = {}

    await page.setViewportSize({ width: 1280, height: 900 })
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
    await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()
    const at1280 = await measureBand(page)
    evidence.at1280 = at1280
    expect(at1280.sidebar.width).toBe(280)
    expect(at1280.nav.links).toHaveLength(5)
    expect(at1280.badges.filter((badge) => badge.visible)).toHaveLength(2)
    expect(at1280.overline?.separatorDisplay, '1280: full breadcrumb separator').not.toBe('none')
    expect(at1280.overline?.petNameDisplay, '1280: full breadcrumb pet name').not.toBe('none')
    expect(at1280.nav.scrollWidth).toBeLessThanOrEqual(at1280.nav.clientWidth)
    expect(at1280.nav.clipped).toEqual([])
    expect(at1280.documentOverflow).toBeLessThanOrEqual(1)
    expect(at1280.headerOverflow).toBeLessThanOrEqual(1)
    expect(at1280.mainOverflow).toBeLessThanOrEqual(1)
    await shot(page, 't24-band-1280-both-badges-light.png', 'band-1280', 'light')

    await page.setViewportSize({ width: 1024, height: 768 })
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
    await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()
    const at1024 = await measureBand(page)
    evidence.at1024 = at1024
    expect(at1024.sidebar.width).toBe(248)
    expect(at1024.nav.links).toHaveLength(5)
    expect(at1024.badges.filter((badge) => badge.visible)).toHaveLength(2)
    expect(at1024.nav.current).toBe('topnav-vaccinations')
    expect(at1024.overline?.separatorDisplay, '1024: degraded breadcrumb').toBe('none')
    expect(at1024.overline?.petNameDisplay, '1024: degraded breadcrumb').toBe('none')
    expect(at1024.overline?.householdLink?.fontSize).toBe('10px')
    expect(at1024.overline?.householdLink?.href).toBe('/')
    expect(at1024.nav.scrollWidth, '1024: nav fits').toBeLessThanOrEqual(at1024.nav.clientWidth)
    expect(at1024.nav.clipped).toEqual([])
    expect(at1024.documentOverflow).toBeLessThanOrEqual(1)
    expect(at1024.headerOverflow).toBeLessThanOrEqual(1)
    expect(at1024.mainOverflow).toBeLessThanOrEqual(1)
    await shot(page, 't24-band-1024-both-badges-light.png', 'band-1024', 'light')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t24-responsive.json'),
      JSON.stringify(evidence, null, 2),
    )
  })

  test('capture inventory', async () => {
    test.setTimeout(60_000)
    const expected = [
      't24-home-1440-light.png',
      't24-home-1440-dark.png',
      't24-pet-home-1440-light.png',
      't24-pet-home-1440-dark.png',
      't24-pet-section-1440-light.png',
      't24-pet-section-1440-dark.png',
      't24-palette-1440-light.png',
      't24-palette-1440-dark.png',
      't24-manage-1440-light.png',
      't24-focus-current-1440-light.png',
      't24-focus-current-1440-dark.png',
      't24-focus-selected-sidebar-1440-light.png',
      't24-focus-selected-sidebar-1440-dark.png',
      't24-band-1280-both-badges-light.png',
      't24-band-1024-both-badges-light.png',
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
      path.join(EVIDENCE, 'verify-t24-frames.json'),
      JSON.stringify({ frames: inventory }, null, 2),
    )
  })
})
