/**
 * TEMPORARY verification harness for task t21 (option C + Household breadcrumb,
 * round 3). Run once with `--grep @t21` against the fresh preview build, then
 * removed; the PNGs and JSON stay under docs/build/. It seeds the demo household
 * and drives the three band states, the breadcrumb, the no-caret rule, the 1024
 * both-badge state and the pet-descriptor/About-card acceptance check.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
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

async function shot(page: Page, name: string): Promise<void> {
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(SHOTS, name), animations: 'disabled' })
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
  await page.waitForTimeout(300)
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

interface BandMeasure {
  path: string
  viewport: number
  theme: string
  nav: {
    left: number
    right: number
    clientWidth: number
    scrollWidth: number
    links: {
      testId: string | null
      label: string
      href: string | null
      ariaCurrent: string | null
      ariaLabel: string | null
      title: string | null
      weight: string
      fontSize: string
      hasDot: boolean
      svgCount: number
      right: number
    }[]
    currentCount: number
    current: string | null
    svgCount: number
    lastLinkRight: number | null
    actionsLeft: number | null
    clipped: string[]
  }
  sidebar: { width: number; state: string | null; current: string[] }
  overline: {
    text: string | null
    innerText: string | null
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
    fontSize: string
    breadcrumbSpanFontSize: string | null
  } | null
  pageTitle: {
    text: string | null
    ariaCurrent: string | null
    width: number
    height: number
    h1Count: number
  } | null
  marks: { petlogMark: number; bandBrand: number }
  badges: { id: string | null; count: string | null; visible: boolean }[]
  headerText: string
  documentOverflow: number
  headerOverflow: number | null
}

async function measure(page: Page): Promise<BandMeasure> {
  return page.evaluate(() => {
    const header = document.querySelector<HTMLElement>('[data-testid="app-header"]')
    const nav = document.querySelector<HTMLElement>('[data-testid="topnav"]')
    const sidebar = document.querySelector<HTMLElement>('[data-testid="app-sidebar"]')
    const overline = document.querySelector<HTMLElement>('[data-testid="page-section"]')
    const h1 = document.querySelector<HTMLElement>('[data-testid="page-title"]')
    const navRight = nav?.getBoundingClientRect().right ?? 0
    const links = [...(nav?.querySelectorAll<HTMLAnchorElement>('a') ?? [])].map((link) => {
      const style = getComputedStyle(link)
      const box = link.getBoundingClientRect()
      return {
        testId: link.getAttribute('data-testid'),
        label: (link.querySelector('span.truncate')?.textContent ?? '').replace(/\s+/gu, ' ').trim(),
        href: link.getAttribute('href'),
        ariaCurrent: link.getAttribute('aria-current'),
        ariaLabel: link.getAttribute('aria-label'),
        title: link.getAttribute('title'),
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
    const separator = overline?.querySelector('.app-breadcrumb-separator') as HTMLElement | null
    const petName = overline?.querySelector('.app-breadcrumb-pet') as HTMLElement | null
    const h1Rect = h1?.getBoundingClientRect()
    const actions = document.querySelector<HTMLElement>('[data-testid="band-actions"]')
    return {
      path: window.location.pathname,
      viewport: window.innerWidth,
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      nav: {
        left: nav?.getBoundingClientRect().left ?? 0,
        right: navRight,
        clientWidth: nav?.clientWidth ?? 0,
        scrollWidth: nav?.scrollWidth ?? 0,
        links: links.map(({ clipped: _clipped, ...rest }) => rest),
        currentCount: links.filter((link) => link.ariaCurrent === 'page').length,
        current: links.find((link) => link.ariaCurrent === 'page')?.testId ?? null,
        svgCount: nav?.querySelectorAll('svg').length ?? 0,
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
              innerText: overline.innerText?.replace(/\s+/gu, ' ').trim() ?? null,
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
              fontSize: getComputedStyle(overline).fontSize,
              breadcrumbSpanFontSize:
                overline.querySelector('.app-breadcrumb') === null
                  ? null
                  : getComputedStyle(overline.querySelector('.app-breadcrumb') as HTMLElement)
                      .fontSize,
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
      badges: [...document.querySelectorAll<HTMLElement>('[data-testid^="nav-badge-"]')].map(
        (badge) => ({
          id: badge.getAttribute('data-testid'),
          count: badge.dataset.count ?? null,
          visible: badge.offsetParent !== null,
        }),
      ),
      headerText: (header?.innerText ?? '').replace(/\s+/gu, ' ').trim(),
      documentOverflow:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
      headerOverflow: header === null ? null : header.scrollWidth - header.clientWidth,
    }
  })
}

const HOME_LABELS = ['Home', 'Appointments', 'Vaccinations', 'Health Records', 'Journal']
const PET_LABELS = ['Overview', 'Appointments', 'Vaccinations', 'Health Records', 'Journal']

test.describe('@t21 option C + breadcrumb', () => {
  test('/: Home current; pet home: Overview current; pet section: section current + Overview at rest', async ({
    page,
  }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    const evidence: Record<string, unknown> = {}

    // ---- `/` -------------------------------------------------------------
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    const home = await measure(page)
    evidence.home = home
    expect(home.nav.links.map((link) => link.label)).toEqual(HOME_LABELS)
    expect(home.nav.current, '/: Home is the current link').toBe('topnav-home')
    expect(home.nav.currentCount, '/: exactly one nav aria-current').toBe(1)
    const homeCurrent = home.nav.links[0]!
    expect(homeCurrent.ariaCurrent).toBe('page')
    expect(homeCurrent.weight, '/: current weight 700').toBe('700')
    expect(homeCurrent.fontSize, '/: current 16px').toBe('16px')
    expect(homeCurrent.hasDot, '/: current has the 6px accent dot').toBe(true)
    expect(home.overline?.dataBreadcrumb, '/: no breadcrumb attribute').toBeNull()
    expect(home.overline?.text, '/: household overline').toBe('Household · 6 pets')
    expect(home.overline?.linkCount, '/: overline is plain text').toBe(0)
    expect(home.pageTitle?.text).toBe('Home')
    expect(home.pageTitle?.ariaCurrent).toBeNull()
    expect(home.pageTitle?.width).toBeLessThanOrEqual(2)
    expect(home.pageTitle?.height).toBeLessThanOrEqual(2)
    expect(home.sidebar.current, '/: no selected pet').toEqual([])
    await shot(page, 't21-home-1440-light.png')

    // ---- `/pets/<id>` -----------------------------------------------------
    await openApp(page, `/pets/${BELLA_ID}`)
    await expect(page.getByTestId('pet-about')).toBeVisible()
    const petHome = await measure(page)
    evidence.petHome = petHome
    expect(petHome.nav.links.map((link) => link.label)).toEqual(PET_LABELS)
    expect(petHome.nav.links[0]?.href).toBe(`/pets/${BELLA_ID}`)
    expect(petHome.nav.current, 'pet home: Overview is current').toBe('topnav-home')
    expect(petHome.nav.links[0]?.ariaCurrent).toBe('page')
    expect(petHome.nav.currentCount, 'pet home: exactly one nav aria-current').toBe(1)
    expect(petHome.nav.links[0]?.weight, 'pet home: Overview 700').toBe('700')
    expect(petHome.nav.links[0]?.fontSize).toBe('16px')
    expect(petHome.nav.links[0]?.hasDot).toBe(true)
    expect(petHome.sidebar.current, 'pet home: sidebar pet marked').toEqual([
      `sidebar-pet-${BELLA_ID}`,
    ])
    expect(petHome.overline?.dataBreadcrumb).toBe('true')
    expect(
      petHome.overline?.text?.replace(/\s+/gu, ''),
      'pet home: breadcrumb',
    ).toBe('Household›Bella')
    expect(petHome.overline?.householdLink).toMatchObject({
      href: '/',
      ariaLabel: 'Household home',
      text: 'Household',
    })
    expect(petHome.overline?.separatorDisplay).not.toBe('none')
    expect(petHome.overline?.petNameDisplay).not.toBe('none')
    expect(petHome.pageTitle?.text).toBe('Bella')
    expect(petHome.pageTitle?.ariaCurrent).toBeNull()
    expect(petHome.pageTitle?.width).toBeLessThanOrEqual(2)
    await shot(page, 't21-pet-home-1440-light.png')

    // Clicking Overview on the pet home is a no-op (same route).
    await page.getByTestId('topnav-home').click()
    await page.waitForTimeout(250)
    expect(new URL(page.url()).pathname).toBe(`/pets/${BELLA_ID}`)
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')

    // ---- `/pets/<id>/<section>` ------------------------------------------
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
    const petSection = await measure(page)
    evidence.petSection = petSection
    expect(petSection.nav.links.map((link) => link.label)).toEqual(PET_LABELS)
    expect(petSection.nav.current, 'pet section: the section is current').toBe(
      'topnav-vaccinations',
    )
    expect(petSection.nav.currentCount, 'pet section: exactly one nav aria-current').toBe(1)
    const overviewAtRest = petSection.nav.links[0]!
    expect(overviewAtRest.ariaCurrent, 'pet section: Overview at rest').toBeNull()
    expect(overviewAtRest.weight, 'pet section: Overview rest weight 500').toBe('500')
    expect(overviewAtRest.fontSize).not.toBe('16px')
    expect(petSection.sidebar.current).toEqual([`sidebar-pet-${BELLA_ID}`])
    expect(
      petSection.overline?.text?.replace(/\s+/gu, ''),
      'pet section: breadcrumb',
    ).toBe('Household›Bella')
    await shot(page, 't21-pet-section-1440-light.png')

    // Overview from a pet section lands on the pet home, never the dashboard.
    await page.getByTestId('topnav-home').click()
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA_ID}$`))
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')

    // Breadcrumb from a pet section lands on `/`.
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await page.getByRole('link', { name: 'Household home' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    expect((await measure(page)).pageTitle?.text).toBe('Home')

    // ---- no caret / no "Back to …" anywhere -------------------------------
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
    evidence.caret = caret
    expect(caret.navSvgCount, 'no icon in the nav (nav 02)').toBe(0)
    expect(caret.firstSlotSvgCount, 'no chevron in the first slot').toBe(0)
    expect(caret.backLabels, 'no Back to … aria-label').toBe(0)
    expect(caret.backTitles, 'no Back to … title').toBe(0)
    expect(caret.bodyHasBackTo, 'no Back to … text').toBe(false)
    expect(caret.firstSlotAriaLabel, 'first slot accessible name = its label').toBeNull()
    expect(caret.firstSlotTitle).toBeNull()

    // ---- household sections and off-section routes ------------------------
    const offSection: Record<string, unknown> = {}
    for (const route of ['/appointments', '/pets', '/profile', '/settings']) {
      await openApp(page, route)
      const m = await measure(page)
      offSection[route] = { current: m.nav.current, currentCount: m.nav.currentCount }
    }
    evidence.offSection = offSection
    expect(offSection['/appointments']).toEqual({ current: 'topnav-appointments', currentCount: 1 })
    expect(offSection['/pets']).toEqual({ current: null, currentCount: 0 })
    expect(offSection['/profile']).toEqual({ current: null, currentCount: 0 })
    expect(offSection['/settings']).toEqual({ current: null, currentCount: 0 })

    // ---- single mark, skip link, one focus style --------------------------
    await openApp(page, '/')
    expect((await measure(page)).marks).toEqual({ petlogMark: 1, bandBrand: 0 })
    await blur(page)
    await page.keyboard.press('Tab')
    expect(
      await page.evaluate(
        () => (document.activeElement as HTMLElement | null)?.getAttribute('data-testid') ?? null,
      ),
      'first Tab is the skip link',
    ).toBe('skip-link')
    await page.keyboard.press('Enter')
    expect(
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.id ?? null),
      'skip link reaches main',
    ).toBe('main-content')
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

    writeFileSync(path.join(EVIDENCE, 'verify-t21-band.json'), JSON.stringify(evidence, null, 2))
  })

  test('dark theme: the three states keep the same band structure', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await setTheme(page, 'dark')
    const shots: Record<string, unknown> = {}

    for (const [state, route] of [
      ['home', '/'],
      ['pet-home', `/pets/${BELLA_ID}`],
      ['pet-section', `/pets/${BELLA_ID}/vaccinations`],
    ] as const) {
      await openApp(page, route)
      await page.waitForTimeout(250)
      const m = await measure(page)
      expect(m.theme).toBe('dark')
      expect(m.nav.currentCount, `${state}: one nav marker`).toBe(1)
      expect(m.nav.svgCount, `${state}: no nav icon`).toBe(0)
      if (state === 'pet-home' || state === 'pet-section') {
        expect(m.overline?.text?.replace(/\s+/gu, '')).toBe('Household›Bella')
      }
      await shot(page, `t21-${state}-1440-dark.png`)
      shots[state] = m
    }
    writeFileSync(path.join(EVIDENCE, 'verify-t21-dark.json'), JSON.stringify(shots, null, 2))
  })

  test('1024: five links, 248 sidebar, both badges; breadcrumb behaviour + nav numbers', async ({
    page,
  }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    // The demo has no visit on its seed day; pin the page clock to its own first
    // upcoming visit day so both attention badges render from demo rows.
    const appointments = await readStore<{ scheduledAt: string; status: string }>(
      page,
      'appointment',
    )
    const upcoming = appointments
      .filter((row) => row.status === 'scheduled')
      .map((row) => row.scheduledAt)
      .sort()
    const visitDay = upcoming[0]
    expect(visitDay, 'demo household has an upcoming visit').toBeDefined()
    await page.clock.setFixedTime(new Date(visitDay as string))
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()

    const evidence: Record<string, unknown> = {}

    // Full breadcrumb at 1280 (still above the degradation breakpoint).
    await page.setViewportSize({ width: 1280, height: 900 })
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
    await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()
    const at1280 = await measure(page)
    evidence.at1280 = at1280
    expect(at1280.overline?.petNameDisplay, '1280: full breadcrumb').not.toBe('none')
    expect(at1280.overline?.text?.replace(/\s+/gu, '')).toBe('Household›Bella')
    expect(at1280.nav.clientWidth).toBe(at1280.nav.scrollWidth)

    // 1024: degraded breadcrumb (Household link only), five links, both badges.
    await page.setViewportSize({ width: 1024, height: 768 })
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
    await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()
    await page.waitForTimeout(300)
    const at1024 = await measure(page)
    evidence.at1024 = at1024
    expect(at1024.viewport).toBe(1024)
    expect(at1024.sidebar.width).toBe(248)
    expect(at1024.nav.links).toHaveLength(5)
    expect(at1024.nav.current).toBe('topnav-vaccinations')
    expect(at1024.nav.currentCount).toBe(1)
    expect(at1024.overline?.householdLink?.href).toBe('/')
    expect(at1024.overline?.householdLink?.ariaLabel).toBe('Household home')
    expect(at1024.overline?.separatorDisplay, '1024: separator hidden').toBe('none')
    expect(at1024.overline?.petNameDisplay, '1024: pet name hidden').toBe('none')
    // t20 documents a 10px degraded breadcrumb; measure what the bytes actually
    // compute (the report records the difference) and ensure it is not larger
    // than the plain overline step.
    expect(Number.parseFloat(at1024.overline?.fontSize ?? '99')).toBeLessThanOrEqual(11)
    expect(at1024.nav.clientWidth, '1024: nav fits its box').toBeGreaterThanOrEqual(
      at1024.nav.scrollWidth,
    )
    expect(at1024.nav.clipped).toEqual([])
    expect(at1024.documentOverflow).toBeLessThanOrEqual(1)
    expect(at1024.headerOverflow).toBeLessThanOrEqual(1)
    await shot(page, 't21-band-1024-both-badges-light.png')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t21-responsive.json'),
      JSON.stringify(evidence, null, 2),
    )
  })

  test('pet descriptor left the band; the pet About card carries species/breed', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await openApp(page, `/pets/${BELLA_ID}`)
    await expect(page.getByTestId('pet-about')).toBeVisible()

    const facts = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>('[data-testid="app-header"]')
      const about = document.querySelector<HTMLElement>('[data-testid="pet-about"]')
      const meta = document.querySelector<HTMLElement>('[data-testid="pet-meta"]')
      const content = document.querySelector<HTMLElement>('[data-testid="app-content"]')
      const text = (element: HTMLElement | null): string =>
        (element?.innerText ?? '').replace(/\s+/gu, ' ').trim()
      return {
        headerText: text(header),
        aboutText: text(about),
        metaText: text(meta),
        contentText: text(content),
      }
    })
    writeFileSync(path.join(EVIDENCE, 'verify-t21-descriptor.json'), JSON.stringify(facts, null, 2))
    expect(facts.headerText, 'band has no pet descriptor').not.toContain('Dog')
    expect(facts.headerText, 'band has no breed descriptor').not.toContain('Golden Retriever')
    expect(facts.aboutText, 'About card shows the species').toContain('Dog')
    expect(facts.aboutText, 'About card shows the breed').toContain('Golden Retriever mix')
  })
})
