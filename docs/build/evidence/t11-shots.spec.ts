/**
 * TEMPORARY delivery-screenshot harness for task t11. Run once with `--grep @t11`
 * against the fresh preview build, then removed; the PNGs and JSON stay under
 * docs/build/. It seeds the opt-in demo household (Daniel Ludwig, six pets) and
 * captures the owner-facing delivery set — never the e2e fixture household.
 */
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { openApp, readStore } from './support/app'
import { expect, test } from './support/fixtures'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

const DEMO_PETS = ['Bella', 'Coco', 'Juniper', 'Miso', 'Nala', 'Pepper'] as const
const BELLA_ID = 'demo-pet-bella'
type Theme = 'light' | 'dark'

interface Frame {
  path: string
  state: string
  width: number
  height: number
  theme: Theme
}

const frames: Frame[] = []

function pngSize(file: string): { width: number; height: number } {
  const buffer = readFileSync(file)
  // PNG IHDR: 8-byte signature, then 4-byte length/type, then width/height.
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

function sha256(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

async function shot(page: Page, name: string): Promise<void> {
  // Let the page-in animation, the 180 ms sidebar slide and the colour
  // transitions settle before a still capture.
  await page.waitForTimeout(450)
  await page.screenshot({ path: path.join(SHOTS, name), animations: 'disabled' })
}

/** Opts into the sample household from the first-run takeover (deterministic). */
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

/** Proves the visible household is the demo one, not the e2e fixture. */
async function expectDemoHousehold(page: Page): Promise<Record<string, unknown>> {
  const sidebarPets = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('[data-testid^="sidebar-pet-"]')].map((row) =>
      (row.querySelector('span.truncate')?.textContent ?? '').trim(),
    ),
  )
  expect(sidebarPets, 'the six demo pets').toEqual([...DEMO_PETS])
  const profileLabel = await page.getByTestId('header-profile').getAttribute('aria-label')
  expect(profileLabel).toBe('Profile — Daniel Ludwig')
  const bodyText = await page.evaluate(() => document.body.innerText)
  for (const stranger of ['Alex Rivera', 'Ravi', 'Tilly', 'e2e-']) {
    expect(bodyText, `fixture household text leaked: ${stranger}`).not.toContain(stranger)
  }
  const greeting = (await page.getByTestId('dashboard-greeting').textContent()) ?? ''
  const dateLine = (await page.getByTestId('dashboard-date').textContent()) ?? ''
  expect(greeting).toMatch(/Good (morning|afternoon|evening), Daniel\b/)
  return { sidebarPets, profileLabel, greeting: greeting.trim(), dateLine: dateLine.trim() }
}

test.describe('@t11 delivery set', () => {
  test('1440 light and dark Home on the demo household', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    const household = await expectDemoHousehold(page)
    const evidence: Record<string, unknown> = { household, home: {} }

    for (const theme of ['light', 'dark'] as const) {
      if (theme === 'dark') {
        await setTheme(page, 'dark')
        await expect(page.getByTestId('dashboard-counters')).toBeVisible()
        // Demo rows survive the theme reload.
        await expectDemoHousehold(page)
      }
      const home = await page.evaluate(() => {
        const greetingRow = document.querySelector<HTMLElement>(
          '[data-testid="dashboard-greeting-row"]',
        )
        const quickLog = document.querySelector<HTMLElement>('[aria-label="Quick log"]')
        const greetingRect = greetingRow?.getBoundingClientRect()
        const quickRect = quickLog?.getBoundingClientRect()
        const visible = (selector: string): boolean => {
          const element = document.querySelector<HTMLElement>(selector)
          return element !== null && element.offsetParent !== null
        }
        return {
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
          greeting: document
            .querySelector('[data-testid="dashboard-greeting"]')
            ?.textContent?.trim(),
          date: document.querySelector('[data-testid="dashboard-date"]')?.textContent?.trim(),
          quickLogInGreetingRow: quickLog !== null && greetingRow?.contains(quickLog) === true,
          quickLogSameRow:
            greetingRect !== undefined &&
            quickRect !== undefined &&
            quickRect.top < greetingRect.bottom &&
            quickRect.bottom > greetingRect.top,
          counters: document.querySelector('[data-testid="dashboard-counters"]')?.textContent
            ?.replace(/\s+/gu, ' ')
            .trim(),
          forecastBars: document.querySelectorAll('[data-testid^="forecast-bar-"]').length,
          rhythmDots: document.querySelectorAll(
            '[data-testid="logging-rhythm"] svg circle[r="2.4"]',
          ).length,
          attentionVisible: visible('[data-testid="attention-rail"]'),
          nextVisitVisible: visible('[data-testid="next-visit"]'),
          recentJournalVisible: visible('[data-testid="recent-journal"]'),
          sidebarPets: [...document.querySelectorAll('[data-testid^="sidebar-pet-"]')].length,
          badges: [...document.querySelectorAll<HTMLElement>('[data-testid^="nav-badge-"]')].map(
            (badge) => ({ id: badge.dataset.testid ?? null, count: badge.dataset.count ?? null }),
          ),
        }
      })
      expect(home.theme).toBe(theme)
      expect(home.quickLogInGreetingRow, 'quick log rides the greeting row').toBe(true)
      expect(home.quickLogSameRow, 'greeting and quick log share one row').toBe(true)
      expect(home.forecastBars, 'seven forecast bars').toBe(7)
      expect(home.rhythmDots, 'ten rhythm dots').toBe(10)
      expect(home.attentionVisible).toBe(true)
      expect(home.nextVisitVisible).toBe(true)
      expect(home.recentJournalVisible).toBe(true)
      expect(home.greeting).toMatch(/Daniel\b/)

      const name = `petlog-final-home-1440-${theme}.png`
      await shot(page, name)
      const size = pngSize(path.join(SHOTS, name))
      expect(size).toEqual({ width: 1440, height: 900 })
      frames.push({ path: name, state: 'home', width: 1440, height: 900, theme })
      ;(evidence.home as Record<string, unknown>)[theme] = { ...home, ...size, file: name }
    }

    writeFileSync(path.join(EVIDENCE, 'verify-t11-home.json'), JSON.stringify(evidence, null, 2))
  })

  test('1440 light pet-scoped section: Bella -> Vaccinations', async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await expectDemoHousehold(page)
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)

    const band = await page.evaluate(() => {
      const nav = [...document.querySelectorAll<HTMLAnchorElement>('[data-testid="topnav"] a')]
      return {
        h1: document.querySelector('[data-testid="page-title"]')?.textContent?.trim(),
        h1AriaCurrent: document
          .querySelector('[data-testid="page-title"]')
          ?.getAttribute('aria-current'),
        overline: document.querySelector('[data-testid="page-section"]')?.textContent?.trim(),
        overlineDisplay:
          document.querySelector('[data-testid="page-section"]') === null
            ? null
            : getComputedStyle(
                document.querySelector('[data-testid="page-section"]') as HTMLElement,
              ).display,
        navLabels: nav.map((link) => (link.querySelector('span.truncate')?.textContent ?? '').trim()),
        current: nav
          .filter((link) => link.getAttribute('data-active') === 'true')
          .map((link) => ({
            testId: link.getAttribute('data-testid'),
            ariaCurrent: link.getAttribute('aria-current'),
            weight: getComputedStyle(link).fontWeight,
          })),
      }
    })
    expect(band.h1).toBe('Bella')
    expect(band.overline).toBe('Dog · Golden Retriever mix')
    expect(band.overlineDisplay).toBe('block')
    expect(band.navLabels).toEqual([
      'Home',
      'Appointments',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    expect(band.current).toEqual([
      { testId: 'topnav-vaccinations', ariaCurrent: 'page', weight: '600' },
    ])

    const name = 'petlog-final-pet-vaccinations-1440-light.png'
    await shot(page, name)
    const size = pngSize(path.join(SHOTS, name))
    expect(size).toEqual({ width: 1440, height: 900 })
    frames.push({ path: name, state: 'pet-vaccinations', width: 1440, height: 900, theme: 'light' })
    writeFileSync(
      path.join(EVIDENCE, 'verify-t11-pet.json'),
      JSON.stringify({ band, file: name, ...size }, null, 2),
    )
  })

  test('1024 with both attention badges and 900 rail on the same pet route', async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await expectDemoHousehold(page)

    // The demo household has no visit *today* (its first upcoming visit is
    // seed+2d). Move the page clock to that visit's own day so both badges
    // render from the demo rows themselves — no fixture or extra rows.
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
    const pinned = await page.evaluate(() => new Date().toDateString())
    expect(pinned).toBe(new Date(visitDay as string).toDateString())

    await page.setViewportSize({ width: 1024, height: 768 })
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('nav-badge-vaccinations')).toBeVisible()
    await expect(page.getByTestId('nav-badge-appointments')).toBeVisible()

    const measure = async () =>
      page.evaluate(() => {
        const nav = document.querySelector<HTMLElement>('[data-testid="topnav"]')
        const sidebar = document.querySelector<HTMLElement>('[data-testid="app-sidebar"]')
        return {
          viewport: window.innerWidth,
          sidebarWidth: sidebar?.getBoundingClientRect().width ?? null,
          sidebarState: sidebar?.getAttribute('data-state') ?? null,
          navLinks: document.querySelectorAll('[data-testid="topnav"] a').length,
          navClientWidth: nav?.clientWidth ?? null,
          navScrollWidth: nav?.scrollWidth ?? null,
          badges: [...document.querySelectorAll<HTMLElement>('[data-testid^="nav-badge-"]')].map(
            (badge) => ({ id: badge.dataset.testid ?? null, count: badge.dataset.count ?? null }),
          ),
          documentOverflow:
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })

    const at1024 = await measure()
    expect(at1024.viewport).toBe(1024)
    expect(at1024.sidebarWidth).toBe(248)
    expect(at1024.sidebarState).toBe('expanded')
    expect(at1024.navLinks).toBe(5)
    expect(at1024.badges.map((badge) => badge.id).sort()).toEqual([
      'nav-badge-appointments',
      'nav-badge-vaccinations',
    ])
    expect(Number(at1024.badges.find((badge) => badge.id === 'nav-badge-appointments')?.count)).toBe(
      1,
    )
    expect(
      Number(at1024.badges.find((badge) => badge.id === 'nav-badge-vaccinations')?.count),
    ).toBeGreaterThan(0)
    expect(at1024.documentOverflow).toBeLessThanOrEqual(1)

    const name1024 = 'petlog-final-pet-vaccinations-1024-light.png'
    await shot(page, name1024)
    const size1024 = pngSize(path.join(SHOTS, name1024))
    expect(size1024).toEqual({ width: 1024, height: 768 })
    frames.push({
      path: name1024,
      state: 'pet-vaccinations',
      width: 1024,
      height: 768,
      theme: 'light',
    })

    await page.setViewportSize({ width: 900, height: 800 })
    await openApp(page, `/pets/${BELLA_ID}/vaccinations`)
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'collapsed')
    const at900 = await measure()
    expect(at900.viewport).toBe(900)
    expect(at900.sidebarWidth).toBe(72)
    expect(at900.sidebarState).toBe('collapsed')
    expect(at900.navLinks).toBe(5)
    expect(at900.documentOverflow).toBeLessThanOrEqual(1)

    const name900 = 'petlog-final-pet-vaccinations-900-light.png'
    await shot(page, name900)
    const size900 = pngSize(path.join(SHOTS, name900))
    expect(size900).toEqual({ width: 900, height: 800 })
    frames.push({
      path: name900,
      state: 'pet-vaccinations',
      width: 900,
      height: 800,
      theme: 'light',
    })

    writeFileSync(
      path.join(EVIDENCE, 'verify-t11-responsive.json'),
      JSON.stringify(
        {
          visitDayPinnedTo: new Date(visitDay as string).toISOString(),
          pinnedLocalDay: pinned,
          at1024,
          at900,
          files: {
            '1024': { name: name1024, ...size1024 },
            '900': { name: name900, ...size900 },
          },
        },
        null,
        2,
      ),
    )
  })

  test('before/after pair: pre-shell capture beside the new Home', async () => {
    test.setTimeout(120_000)
    // "Before" is the previous shipped shell capture from the last milestone.
    const beforeSource = path.join(SHOTS, 'm5-1440-dashboard.png')
    const before = path.join(SHOTS, 'petlog-final-before-home-1440-light.png')
    copyFileSync(beforeSource, before)
    const beforeSize = pngSize(before)
    expect(beforeSize).toEqual({ width: 1440, height: 900 })

    // "After" is this delivery's Home frame (already captured above).
    const after = path.join(SHOTS, 'petlog-final-home-1440-light.png')
    const afterSize = pngSize(after)
    expect(afterSize).toEqual({ width: 1440, height: 900 })

    frames.push({
      path: 'petlog-final-before-home-1440-light.png',
      state: 'home-before',
      width: 1440,
      height: 900,
      theme: 'light',
    })

    writeFileSync(
      path.join(EVIDENCE, 'verify-t11-before-after.json'),
      JSON.stringify(
        {
          before: {
            file: 'petlog-final-before-home-1440-light.png',
            copiedFrom: 'm5-1440-dashboard.png',
            ...beforeSize,
            sha256: sha256(before),
            sourceSha256: sha256(beforeSource),
          },
          after: {
            file: 'petlog-final-home-1440-light.png',
            ...afterSize,
            sha256: sha256(after),
          },
        },
        null,
        2,
      ),
    )

    writeFileSync(
      path.join(EVIDENCE, 'verify-t11-frames.json'),
      JSON.stringify({ frames }, null, 2),
    )
  })
})
