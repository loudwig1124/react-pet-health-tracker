/**
 * TEMPORARY verification harness for task t5 (PetLog gate + visual
 * verification). It is run once with `--grep @t5` and then removed; the PNGs
 * and JSON evidence it writes stay in docs/build/.
 *
 * It drives the product by hand: the pets sidebar, the contextual top nav, the
 * pet scope, the theme toggle (normal + reduced motion + no View Transitions)
 * and measures WCAG contrast from the real rendered DOM in both themes.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { openApp, writeStore } from './support/app'
import { expect, test } from './support/fixtures'

/** `Document.getAnimations` accepts the `subtree` option in Chromium/TS DOM lib. */
type AnimationsDocument = Document & {
  getAnimations: (options?: { subtree?: boolean }) => Animation[]
}

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

const PET_IDS = {
  bella: 'demo-pet-bella',
  miso: 'demo-pet-miso',
} as const

const SIDEBAR_PETS = [
  'Bella',
  'Miso',
  'Coco',
  'Nala',
  'Pepper',
  'Juniper',
]

async function shot(
  page: import('@playwright/test').Page,
  name: string,
  animations: 'allow' | 'disabled' = 'disabled',
): Promise<void> {
  // Let the 200 ms page-in animation settle before a still capture.
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(SHOTS, name), animations })
}

/** Seeds the real demo household through the first-run shortcut. */
async function seedDemo(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByTestId('first-run')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('first-run-sample').click()
  await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('sidebar-pets')).toBeVisible()
  await expect(page.locator('[data-testid^="sidebar-pet-"]')).toHaveCount(6)
  // Let the "Sample household loaded" toast expire so stills are clean.
  await expect(page.locator('[data-testid^="toast-"]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
}

/** A named owner with no pets: the shell renders with an empty pets sidebar. */
async function seedOwnerOnly(page: import('@playwright/test').Page): Promise<void> {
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
  const scoped = window as unknown as {
    __t5VtCalls: number
    __t5NoReload: string
  }
  scoped.__t5VtCalls = 0
  const original = Document.prototype.startViewTransition
  if (typeof original === 'function') {
    Document.prototype.startViewTransition = function patched(
      this: Document,
      callback: () => void,
    ): unknown {
      scoped.__t5VtCalls += 1
      return original.call(this, callback)
    } as typeof Document.prototype.startViewTransition
  }
}

const CONTRAST_HELPER = `(() => {
  function parseColor(value) {
    const match = /rgba?\\(([^)]+)\\)/.exec(value)
    if (match === null) return { r: 0, g: 0, b: 0, a: 0 }
    const parts = match[1].split(/[ ,\\/]+/).filter(Boolean).map(Number)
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
  window.__t5measure = (query) => {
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

async function measureContrast(page: import('@playwright/test').Page) {
  await page.evaluate(CONTRAST_HELPER)
  return page.evaluate(() => {
    const measure = (window as unknown as { __t5measure: (s: string, t?: string) => unknown })
      .__t5measure
    const samples = [
      measure('[data-testid="page-title"]'),
      measure('[data-testid="vaccinations-table"] tbody tr:first-child td:nth-child(2)'),
      measure('[data-testid="vaccinations-count"]'),
      measure('[data-testid="app-sidebar"] p'),
      measure('[data-testid="due-chip-overdue"]'),
      measure('[data-testid="due-chip-due_soon"]'),
      measure('[data-testid="due-chip-up_to_date"]'),
    ]
    return samples.filter((sample) => sample !== null) as ContrastSample[]
  })
}

test.describe('@t5 light shell + scope rule', () => {
  test('captures 1440/1024/900 light states and drives the pet scope by hand', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    // The shell contract: pets only in the sidebar, five sections in the nav.
    const topNavLabels = (
      await page.locator('[data-testid="topnav"] a > span.truncate').allTextContents()
    ).map((label) => label.trim())
    expect(topNavLabels).toEqual([
      'Home',
      'Appointments',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    const sidebarLabels = await page
      .locator('[data-testid="app-sidebar"] a')
      .evaluateAll((links) =>
        links.map((link) => {
          const ariaLabel = link.getAttribute('aria-label')
          if (ariaLabel !== null) return ariaLabel.trim()
          const labelSpan = link.querySelector('span.truncate')
          return (labelSpan?.textContent ?? link.textContent ?? '').trim()
        }),
      )
    for (const name of SIDEBAR_PETS) expect(sidebarLabels).toContain(name)
    expect(sidebarLabels).toContain('All pets')
    expect(
      sidebarLabels.filter((label) =>
        /Dashboard|Appointments|Vaccinations|Health Records|Journal|Profile|Settings/.test(label),
      ),
    ).toEqual([])
    await expect(page.getByTestId('sidebar-add-pet')).toBeVisible()
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')

    // Home (populated sidebar + Home active) at the three widths.
    await shot(page, 'petlog-light-home-1440.png')
    await shot(page, 'petlog-light-1440.png')
    await page.setViewportSize({ width: 1024, height: 768 })
    await shot(page, 'petlog-light-home-1024.png')
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')
    await page.setViewportSize({ width: 900, height: 800 })
    await shot(page, 'petlog-light-home-900.png')
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'collapsed')
    await expect(page.getByTestId('sidebar-add-pet')).toBeVisible()
    await page.setViewportSize({ width: 1440, height: 900 })

    // Top-nav fit at 1024 (the narrowest width where the sidebar is expanded):
    // measure how much of the last label sits outside the nav's scroll box.
    await page.setViewportSize({ width: 1024, height: 768 })
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')
    await page.waitForTimeout(250)
    const navFit = await page.evaluate(() => {
      const nav = document.querySelector('[data-testid="topnav"]') as HTMLElement | null
      const journal = document.querySelector('[data-testid="topnav-journal"]') as HTMLElement | null
      if (nav === null || journal === null) return null
      const navRect = nav.getBoundingClientRect()
      const journalRect = journal.getBoundingClientRect()
      return {
        viewport: window.innerWidth,
        navClientWidth: nav.clientWidth,
        navScrollWidth: nav.scrollWidth,
        overflowPx: nav.scrollWidth - nav.clientWidth,
        journalRightOutsidePx: Math.max(0, Math.round(journalRect.right - navRect.right)),
        journalVisiblePx: Math.max(0, Math.round(navRect.right - journalRect.left)),
        journalWidthPx: Math.round(journalRect.width),
      }
    })
    writeFileSync(
      path.join(EVIDENCE, 'verify-t5-nav-fit.json'),
      `${JSON.stringify(navFit, null, 2)}\n`,
    )
    await shot(page, 'petlog-light-topnav-1024.png')
    await page.setViewportSize({ width: 1440, height: 900 })

    // Household section: the active indicator without a pet scope.
    await page.getByTestId('topnav-appointments').click()
    await expect(page.getByTestId('page-title')).toHaveText('Appointments')
    await expect(page).toHaveURL((url) => url.pathname === '/appointments')
    await expect(page.getByTestId('appointments-filter-pet')).toBeVisible()
    await expect(page.getByTestId('appointments-count')).toHaveText('6 visits')
    await expect(page.getByTestId('topnav-appointments')).toHaveAttribute('aria-current', 'page')
    await shot(page, 'petlog-light-household-appointments-1440.png')

    // 1. Select a pet in the sidebar: it opens that pet's overview.
    await page.getByTestId('topnav-home').click()
    await expect(page).toHaveURL((url) => url.pathname === '/')
    await expect(page.getByTestId('page-title')).toHaveText('Home')
    await page.getByTestId(`sidebar-pet-${PET_IDS.bella}`).click()
    await expect(page).toHaveURL((url) => url.pathname === `/pets/${PET_IDS.bella}`)
    await expect(page.getByTestId('pet-detail')).toBeVisible()
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')

    // 2. Press Appointments: it lands on THAT pet's appointments.
    await page.getByTestId('topnav-appointments').click()
    await expect(page).toHaveURL((url) => url.pathname === `/pets/${PET_IDS.bella}/appointments`)
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('page-section')).toHaveText('Appointments')
    await expect(page.getByTestId('pet-section-appointments')).toBeVisible()
    await expect(page.getByTestId('appointments-filter-pet')).toHaveCount(0)
    await expect(page.getByTestId('appointments-count')).toHaveText('1 visit')
    const scopedPetCells = (
      await page.locator('[data-testid^="appointment-row-"] td:nth-child(2)').allTextContents()
    ).map((cell) => cell.trim())
    expect(scopedPetCells.length).toBeGreaterThan(0)
    expect([...new Set(scopedPetCells)]).toEqual(['Bella'])
    await expect(page.getByTestId(`sidebar-pet-${PET_IDS.bella}`)).toHaveAttribute(
      'data-active',
      'true',
    )
    await shot(page, 'petlog-light-scoped-appointments-1440.png')
    await page.setViewportSize({ width: 1024, height: 768 })
    await shot(page, 'petlog-light-scoped-appointments-1024.png')
    await page.setViewportSize({ width: 900, height: 800 })
    await shot(page, 'petlog-light-scoped-appointments-900.png')
    await page.setViewportSize({ width: 1440, height: 900 })

    // 3. Home clears the scope; the same section is household-wide.
    await page.getByTestId('topnav-home').click()
    await expect(page).toHaveURL((url) => url.pathname === '/')
    await expect(page.getByTestId('page-title')).toHaveText('Home')
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    await expect(page.getByTestId(`sidebar-pet-${PET_IDS.bella}`)).toHaveAttribute(
      'data-active',
      'false',
    )
    await page.getByTestId('topnav-appointments').click()
    await expect(page).toHaveURL((url) => url.pathname === '/appointments')
    await expect(page.getByTestId('appointments-filter-pet')).toBeVisible()
    await expect(page.getByTestId('appointments-count')).toHaveText('6 visits')
    const householdPetCells = (
      await page.locator('[data-testid^="appointment-row-"] td:nth-child(2)').allTextContents()
    ).map((cell) => cell.trim())
    expect(new Set(householdPetCells).size).toBeGreaterThan(1)

    // The wordmark clears the scope too.
    await page.goto(`/pets/${PET_IDS.bella}/vaccinations`)
    await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
    await page.getByTestId('topnav-brand').click()
    await expect(page).toHaveURL((url) => url.pathname === '/')
    await page.goto(`/pets/${PET_IDS.miso}/journal`)
    await expect(page.getByTestId('pet-section-journal')).toBeVisible()
    await page.getByTestId('sidebar-brand').click()
    await expect(page).toHaveURL((url) => url.pathname === '/')

    // 4. Reload keeps the scoped route and state.
    await page.goto(`/pets/${PET_IDS.bella}/appointments`)
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page).toHaveURL((url) => url.pathname === `/pets/${PET_IDS.bella}/appointments`)
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('page-section')).toHaveText('Appointments')
    await expect(page.getByTestId('topnav-appointments')).toHaveAttribute('aria-current', 'page')

    // 5. A pasted deep link keeps the pet scope (fresh document, no client nav).
    await page.goto(`/pets/${PET_IDS.miso}/vaccinations`)
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page).toHaveURL((url) => url.pathname === `/pets/${PET_IDS.miso}/vaccinations`)
    await expect(page.getByTestId('page-title')).toHaveText('Miso')
    await expect(page.getByTestId('page-section')).toHaveText('Vaccinations')
    await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
    await expect(page.getByTestId('vaccinations-filter-pet')).toHaveCount(0)
    const deepLinkPets = (
      await page.locator('[data-testid^="vaccination-row-"] td:nth-child(1)').allTextContents()
    ).map((cell) => cell.trim())
    expect(deepLinkPets.length).toBeGreaterThan(0)
    expect([...new Set(deepLinkPets)]).toEqual(['Miso'])
    await expect(page.getByTestId(`sidebar-pet-${PET_IDS.miso}`)).toHaveAttribute(
      'data-active',
      'true',
    )
    await shot(page, 'petlog-light-scoped-vaccinations-1440.png')
  })
})

test.describe('@t5 light empty sidebar', () => {
  test('captures the empty pets sidebar at 1440/1024/900 and dark 1440', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedOwnerOnly(page)

    await expect(page.getByTestId('sidebar-add-pet')).toBeVisible()
    await expect(page.getByTestId('sidebar-add-pet-empty')).toBeVisible()
    await shot(page, 'petlog-light-sidebar-empty-1440.png')
    await page.setViewportSize({ width: 1024, height: 768 })
    await shot(page, 'petlog-light-sidebar-empty-1024.png')
    await page.setViewportSize({ width: 900, height: 800 })
    await shot(page, 'petlog-light-sidebar-empty-900.png')
    await page.setViewportSize({ width: 1440, height: 900 })

    // Dark empty shell, through the real toggle (no fallback).
    await page.getByTestId('header-theme-toggle').click()
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await page.waitForTimeout(600)
    await shot(page, 'petlog-dark-sidebar-empty-1440.png')
  })
})

test.describe('@t5 dark shell + toggle', () => {
  test('the reveal runs, the page flips without reload and the choice survives reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(recordViewTransitions)
    await seedDemo(page)
    await page.evaluate(() => {
      ;(window as unknown as { __t5NoReload: string }).__t5NoReload = 'kept'
    })

    const read = () => {
      const root = document.documentElement
      const scoped = window as unknown as {
        __t5VtCalls: number
        __t5NoReload: string
      }
      const animations = (document as AnimationsDocument)
        .getAnimations({ subtree: true })
        .map((animation) => (animation as unknown as { animationName?: string }).animationName)
        .filter((name): name is string => typeof name === 'string' && name !== '')
      const pseudo = (document as AnimationsDocument)
        .getAnimations({ subtree: true })
        .map((animation) => {
          const effect = animation.effect as KeyframeEffect | null
          const target = effect?.target as unknown as { pseudoElement?: string } | null
          return {
            name: (animation as unknown as { animationName?: string }).animationName ?? '',
            pseudo: target?.pseudoElement ?? '',
            duration:
              typeof effect?.getTiming().duration === 'number' ? effect?.getTiming().duration : -1,
            properties: (() => {
              try {
                return effect?.getKeyframes().flatMap((frame) => Object.keys(frame)) ?? []
              } catch {
                return []
              }
            })(),
          }
        })
      return {
        calls: scoped.__t5VtCalls,
        marker: scoped.__t5NoReload,
        duration: root.style.getPropertyValue('--theme-toggle-duration'),
        radius: root.style.getPropertyValue('--theme-toggle-r'),
        x: root.style.getPropertyValue('--theme-toggle-x'),
        y: root.style.getPropertyValue('--theme-toggle-y'),
        dark: root.classList.contains('dark'),
        preference: root.dataset.themePreference,
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        animations,
        pseudo,
        themeCircleAnimations: animations.filter((name) => name === 'theme-circle').length,
        revealProperties: pseudo
          .filter((entry) => entry.name === 'theme-circle')
          .flatMap((entry) => entry.properties)
          .filter((property) => /^clip-?path$/i.test(property)).length,
        revealPseudoTargets: pseudo
          .filter((entry) => entry.name === 'theme-circle')
          .map((entry) => entry.pseudo),
      }
    }

    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
    await page.getByTestId('header-theme-toggle').click()
    // The circle geometry is written synchronously by the click handler.
    const immediate = await page.evaluate(read)
    // The theme class lands in the View Transition update callback (next frame).
    await expect(page.locator('html')).toHaveClass(/\bdark\b/, { timeout: 2_000 })
    // Mid-reveal stills: the view-transition snapshot needs a paint or two, then
    // the 400 ms clip-path circle is part-way across the viewport.
    await page.waitForTimeout(130)
    await page.screenshot({ path: path.join(SHOTS, 'petlog-toggle-reveal-mid-1440.png') })
    await page.waitForTimeout(110)
    await page.screenshot({ path: path.join(SHOTS, 'petlog-toggle-reveal-late-1440.png') })
    const during = await page.evaluate(read)
    await page.waitForTimeout(700)
    const settled = await page.evaluate(read)

    expect(immediate.calls, 'startViewTransition called once').toBe(1)
    expect(immediate.duration).toBe('400ms')
    expect(immediate.radius).toMatch(/px$/)
    expect(immediate.x).toMatch(/px$/)
    expect(immediate.y).toMatch(/px$/)
    expect(immediate.marker, 'no reload happened').toBe('kept')

    expect(during.dark, 'first frame after the click is dark').toBe(true)
    expect(during.preference).toBe('dark')
    expect(during.bodyBackground).toBe('rgb(20, 23, 26)')
    expect(during.marker, 'marker survives the reveal').toBe('kept')
    expect(
      during.themeCircleAnimations,
      `theme-circle animation during the reveal (animations: ${JSON.stringify(during.pseudo)})`,
    ).toBeGreaterThanOrEqual(1)
    expect(during.revealProperties, 'theme-circle animates clip-path').toBeGreaterThanOrEqual(1)

    expect(settled.marker, 'marker still present after the reveal').toBe('kept')
    expect(settled.themeCircleAnimations, 'no reveal animation left running').toBe(0)
    expect(settled.dark).toBe(true)

    const stored = await page.evaluate(() => localStorage.getItem('pet-health.theme.v1'))
    expect(stored).toBe('dark')

    // The choice survives a reload.
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    const afterReload = await page.evaluate(() => ({
      dark: document.documentElement.classList.contains('dark'),
      preference: document.documentElement.dataset.themePreference,
      stored: localStorage.getItem('pet-health.theme.v1'),
    }))
    expect(afterReload).toEqual({ dark: true, preference: 'dark', stored: 'dark' })
    await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })

    // No light surface may survive the dark theme.
    const lightSurfaces = await page.evaluate(() => {
      const results: { tag: string; testId: string | null; background: string }[] = []
      for (const element of document.querySelectorAll('body *')) {
        const rect = element.getBoundingClientRect()
        if (rect.width * rect.height < 10_000) continue
        const style = getComputedStyle(element)
        if (style.display === 'none' || style.visibility === 'hidden') continue
        const match = /rgba?\(([^)]+)\)/.exec(style.backgroundColor)
        if (match === null) continue
        const raw = match[1] ?? ''
        const parts = raw.split(/[ ,/]+/).filter(Boolean).map(Number)
        if (parts.length > 3 && (parts[3] ?? 1) < 0.5) continue
        const [r = 0, g = 0, b = 0] = parts
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
        if (luminance > 0.85) {
          results.push({
            tag: element.tagName.toLowerCase(),
            testId: element.getAttribute('data-testid'),
            background: style.backgroundColor,
          })
        }
      }
      return results
    })
    expect(lightSurfaces, 'no large light background in dark mode').toEqual([])

    // Dark states at 1440: Home, a household section, a scoped section.
    await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    await shot(page, 'petlog-dark-home-1440.png')
    await shot(page, 'petlog-dark-1440.png')
    await page.getByTestId('topnav-appointments').click()
    await expect(page.getByTestId('page-title')).toHaveText('Appointments')
    await expect(page.getByTestId('topnav-appointments')).toHaveAttribute('aria-current', 'page')
    await shot(page, 'petlog-dark-household-appointments-1440.png')
    // Selecting a pet while a section is open keeps that section: it lands on
    // that pet's appointments, which is the scoped dark shot.
    await page.getByTestId(`sidebar-pet-${PET_IDS.bella}`).click()
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
    await expect(page.getByTestId('pet-section-appointments')).toBeVisible()
    await shot(page, 'petlog-dark-scoped-appointments-1440.png')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t5-toggle.json'),
      `${JSON.stringify({ immediate, during, settled, afterReload, lightSurfaces }, null, 2)}\n`,
    )
  })
})

test.describe('@t5 toggle fallbacks', () => {
  test('prefers-reduced-motion flips cleanly with no transition and no half-painted frame', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(recordViewTransitions)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await seedOwnerOnly(page)

    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
    await page.getByTestId('header-theme-toggle').click()
    await page.waitForTimeout(400)
    const probe = await page.evaluate(() => {
      const scoped = window as unknown as { __t5VtCalls: number }
      return {
        calls: scoped.__t5VtCalls,
        dark: document.documentElement.classList.contains('dark'),
        geometry: document.documentElement.style.getPropertyValue('--theme-toggle-r'),
        circleAnimations: (document as AnimationsDocument)
          .getAnimations({ subtree: true })
          .map((animation) => (animation as unknown as { animationName?: string }).animationName)
          .filter((name) => name === 'theme-circle').length,
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        sidebarBackground: getComputedStyle(
          document.querySelector('[data-testid="app-sidebar"]') as Element,
        ).backgroundColor,
        headerBackground: getComputedStyle(
          document.querySelector('[data-testid="app-header"]') as Element,
        ).backgroundColor,
      }
    })
    expect(probe.calls, 'no view transition under reduced motion').toBe(0)
    expect(probe.geometry, 'no circle geometry written').toBe('')
    expect(probe.circleAnimations).toBe(0)
    expect(probe.dark).toBe(true)
    expect(probe.bodyBackground).toBe('rgb(20, 23, 26)')
    expect(probe.sidebarBackground).toBe('rgb(20, 23, 26)')
    expect(probe.headerBackground).toBe('rgb(20, 23, 26)')
    await shot(page, 'petlog-dark-toggle-reduced-motion-1440.png')
    writeFileSync(
      path.join(EVIDENCE, 'verify-t5-fallback-reduced-motion.json'),
      `${JSON.stringify(probe, null, 2)}\n`,
    )
  })

  test('a missing startViewTransition flips cleanly with no error and no half-painted frame', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(() => {
      Object.defineProperty(Document.prototype, 'startViewTransition', {
        value: undefined,
        configurable: true,
        writable: true,
      })
    })
    await seedOwnerOnly(page)

    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
    const before = await page.evaluate(() => typeof document.startViewTransition)
    expect(before, 'the API really is unavailable').toBe('undefined')

    await page.getByTestId('header-theme-toggle').click()
    await page.waitForTimeout(400)
    const probe = await page.evaluate(() => ({
      available: typeof document.startViewTransition,
      dark: document.documentElement.classList.contains('dark'),
      geometry: document.documentElement.style.getPropertyValue('--theme-toggle-r'),
      circleAnimations: (document as AnimationsDocument)
        .getAnimations({ subtree: true })
        .map((animation) => (animation as unknown as { animationName?: string }).animationName)
        .filter((name) => name === 'theme-circle').length,
      bodyBackground: getComputedStyle(document.body).backgroundColor,
      topNavBackground: getComputedStyle(
        document.querySelector('[data-testid="app-header"]') as Element,
      ).backgroundColor,
    }))
    expect(probe.available).toBe('undefined')
    expect(probe.dark).toBe(true)
    expect(probe.geometry).toBe('')
    expect(probe.circleAnimations).toBe(0)
    expect(probe.bodyBackground).toBe('rgb(20, 23, 26)')
    expect(probe.topNavBackground).toBe('rgb(20, 23, 26)')
    await shot(page, 'petlog-dark-toggle-no-view-transition-1440.png')
    writeFileSync(
      path.join(EVIDENCE, 'verify-t5-fallback-no-view-transition.json'),
      `${JSON.stringify(probe, null, 2)}\n`,
    )
  })
})

test.describe('@t5 contrast', () => {
  test('body text, muted captions and status chips meet AA in both themes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await openApp(page, '/vaccinations')
    await expect(page.getByTestId('vaccinations-table')).toBeVisible()

    const light = await measureContrast(page)
    expect(light.length, 'measured every sample in light').toBe(7)
    expect(light.filter((sample) => sample.theme === 'light')).toHaveLength(7)

    await page.getByTestId('header-theme-toggle').click()
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await page.waitForTimeout(600)
    const dark = await measureContrast(page)
    expect(dark.length, 'measured every sample in dark').toBe(7)
    expect(dark.filter((sample) => sample.theme === 'dark')).toHaveLength(7)

    const failures = [...light, ...dark].filter((sample) => sample.ratio < 4.5)
    writeFileSync(
      path.join(EVIDENCE, 'verify-t5-contrast.json'),
      `${JSON.stringify({ light, dark, failures }, null, 2)}\n`,
    )
    expect(failures, `contrast failures: ${JSON.stringify(failures)}`).toEqual([])
  })
})
