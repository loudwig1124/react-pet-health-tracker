/**
 * t28 review probe — independent desktop/mobile spot-check of the frozen
 * t32 build (docs/build/evidence/t32-report.md, build 01:46:52).
 *
 * Not a verifier: it re-measures a small set of anchors the review must
 * independently confirm (desktop at 1440/1024 unchanged; mobile frame at
 * 390/360; Home order/strip/calendar deep link; the 767/768 boundary).
 * Run:  PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t28-probe.mjs
 * (serves /tmp/t32-dist-Iuh7YE through /tmp/t28_server.py on port 4701)
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'

import { chromium } from '@playwright/test'

const BASE = process.env.BASE ?? 'http://127.0.0.1:4701'
const OUT = path.resolve(process.cwd(), 'docs/build/evidence/t28-probe.json')

const results = {
  task: 't28-review-mobile-vs-plan-13',
  base: BASE,
  capturedAt: new Date().toISOString(),
  consoleErrors: [],
  pageErrors: [],
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('console', (message) => {
  if (message.type() === 'error') {
    results.consoleErrors.push(message.text())
  }
})
page.on('pageerror', (error) => results.pageErrors.push(String(error)))

const waitDashboard = async () => {
  await page.getByTestId('dashboard-counters').waitFor({ state: 'visible', timeout: 20_000 })
  await page.waitForTimeout(300)
}

async function measureDesktop() {
  return page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        width: rect.width,
        height: rect.height,
      }
    }
    const title = document.querySelector('[data-testid="page-title"]')
    const meta = document.querySelector('[data-testid="page-meta"]')
    const metaStyle = meta === null ? null : getComputedStyle(meta)
    const metaBox = meta?.getBoundingClientRect() ?? null
    const metaLineHeight = metaStyle === null ? 0 : Number.parseFloat(metaStyle.lineHeight)
    const table = document.querySelector('[data-testid="vaccinations-table"]')
    let card = table
    while (card !== null && !String(card.className ?? '').includes('rounded-xl')) {
      card = card.parentElement
    }
    const navLinks = [...document.querySelectorAll('#topnav a')]
    const titleStyle = title === null ? null : getComputedStyle(title)
    return {
      header: box('[data-testid="app-header"]'),
      sidebar: box('[data-testid="app-sidebar"]'),
      pageHead: box('[data-testid="page-head"]'),
      title: {
        box: box('[data-testid="page-title"]'),
        font: titleStyle?.fontSize ?? null,
        lineHeight: titleStyle?.lineHeight ?? null,
        weight: titleStyle?.fontWeight ?? null,
      },
      meta: {
        box: metaBox,
        lines:
          metaBox === null || metaLineHeight === 0
            ? null
            : Math.round(metaBox.height / metaLineHeight),
      },
      action: box('[data-testid="page-actions"]'),
      tableCard: card === null ? null : card.getBoundingClientRect().top,
      navLastRight:
        navLinks.length === 0
          ? null
          : navLinks[navLinks.length - 1]?.getBoundingClientRect().right ?? null,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
}

async function measureHomeDesktop() {
  return page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height }
    }
    return {
      row1: box('[data-testid="dashboard-appointments-row"]'),
      nextAppointments: box('[data-testid="next-appointments"]'),
      calendar: box('[data-testid="home-calendar"]'),
      attention: box('[data-testid="attention-rail"]'),
      journal: box('[data-testid="recent-journal"]'),
    }
  })
}

async function measureMobile() {
  return page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        width: rect.width,
        height: rect.height,
      }
    }
    const tabs = [...document.querySelectorAll('[data-testid^="mobile-tab-"]')].filter(
      (element) => element.tagName === 'A',
    )
    const cells = [...document.querySelectorAll('[data-testid^="counter-"]')].filter(
      (element) => element.tagName === 'A',
    )
    const order = ['next-appointments', 'home-calendar', 'attention-rail', 'recent-journal'].map(
      (id) => ({ id, top: box(`[data-testid="${id}"]`)?.top ?? null }),
    )
    const title = box('[data-testid="page-title"]')
    return {
      shell: document.querySelector('[data-testid="app-shell"]')?.getAttribute('data-shell'),
      headerCount: document.querySelectorAll('[data-testid="app-header"]').length,
      sidebarCount: document.querySelectorAll('[data-testid="app-sidebar"]').length,
      topBar: box('[data-testid="mobile-top-bar"]'),
      tabBar: box('[data-testid="mobile-tab-bar"]'),
      tabBarBottom: document.querySelector('[data-testid="mobile-tab-bar"]')?.getBoundingClientRect()
        .bottom,
      tabs: tabs.map((tab) => ({
        testid: tab.getAttribute('data-testid'),
        current: tab.getAttribute('aria-current'),
        label: tab.querySelector('[data-testid^="mobile-tab-label-"]')?.textContent?.trim() ?? '',
      })),
      order,
      cells: cells.map((cell) => ({
        id: cell.getAttribute('data-testid'),
        top: cell.getBoundingClientRect().top,
        left: cell.getBoundingClientRect().left,
        width: cell.getBoundingClientRect().width,
        height: cell.getBoundingClientRect().height,
      })),
      dots: document.querySelectorAll('[data-testid="home-calendar"] [class*="after:bg-primary"]')
        .length,
      title,
      titleFont: (() => {
        const element = document.querySelector('[data-testid="page-title"]')
        return element === null ? null : getComputedStyle(element).fontSize
      })(),
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
}

async function gotoRoute(path) {
  await page.goto(BASE + path)
  await page.getByTestId('app-shell').waitFor({ state: 'visible', timeout: 20_000 })
}

// Seed the demo household through the shipped first-run takeover.
await page.goto(BASE + '/')
await page.getByTestId('first-run').waitFor({ state: 'visible', timeout: 30_000 })
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor({ state: 'visible', timeout: 30_000 })
await waitDashboard()

// Desktop 1440 — the section page anchors.
await page.setViewportSize({ width: 1440, height: 900 })
await gotoRoute('/pets/demo-pet-bella/vaccinations')
await page.getByTestId('vaccinations-table').waitFor({ state: 'visible', timeout: 20_000 })
await page.waitForTimeout(500)
results.desktop1440 = await measureDesktop()

// Desktop Home row 1.
await gotoRoute('/')
await waitDashboard()
results.home1440 = await measureHomeDesktop()

// Desktop 1024 — still the desktop frame.
await page.setViewportSize({ width: 1024, height: 768 })
await gotoRoute('/pets/demo-pet-bella/vaccinations')
await page.getByTestId('vaccinations-table').waitFor({ state: 'visible', timeout: 20_000 })
await page.waitForTimeout(400)
results.desktop1024 = await measureDesktop()

// Mobile 390 — frame, Home order/strip/calendar, then the compact section head.
await page.setViewportSize({ width: 390, height: 844 })
await page.goto(BASE + '/')
await page.getByTestId('mobile-tab-bar').waitFor({ state: 'visible', timeout: 20_000 })
await waitDashboard()
results.mobile390 = await measureMobile()

const marked = page.locator('[data-testid="home-calendar"] [class*="after:bg-primary"]').first()
const day = ((await marked.textContent()) ?? '').trim()
await marked.locator('button').click()
await page.waitForURL(/\/appointments\?day=/u, { timeout: 10_000 })
results.deepLink = {
  day,
  path: new URL(page.url()).pathname,
  search: new URL(page.url()).search,
  title: await page.getByTestId('page-title').textContent(),
  dayChip: await page.getByTestId('appointments-day-chip').textContent(),
}
await page.goBack()
await page.getByTestId('mobile-tab-bar').waitFor({ state: 'visible', timeout: 10_000 })

await page.goto(BASE + '/pets/demo-pet-bella/vaccinations')
await page.getByTestId('vaccinations-cards').waitFor({ state: 'visible', timeout: 20_000 })
await page.waitForTimeout(400)
results.sectionMobile = await measureMobile()

// Mobile 360 — column width and strip re-measured.
await page.setViewportSize({ width: 360, height: 800 })
await page.goto(BASE + '/')
await page.getByTestId('mobile-tab-bar').waitFor({ state: 'visible', timeout: 20_000 })
await waitDashboard()
results.mobile360 = await measureMobile()

// 767/768 boundary.
await page.setViewportSize({ width: 767, height: 800 })
await page.goto(BASE + '/')
await page.waitForTimeout(400)
results.boundary767 = await page.evaluate(() => ({
  width: window.innerWidth,
  headerCount: document.querySelectorAll('[data-testid="app-header"]').length,
  mobileTopBar: document.querySelectorAll('[data-testid="mobile-top-bar"]').length,
  mobileTabBar: document.querySelectorAll('[data-testid="mobile-tab-bar"]').length,
}))
await page.setViewportSize({ width: 768, height: 800 })
await page.goto(BASE + '/')
await page.waitForTimeout(500)
results.boundary768 = await page.evaluate(() => ({
  width: window.innerWidth,
  headerCount: document.querySelectorAll('[data-testid="app-header"]').length,
  mobileTopBar: document.querySelectorAll('[data-testid="mobile-top-bar"]').length,
  mobileTabBar: document.querySelectorAll('[data-testid="mobile-tab-bar"]').length,
  headerHeight:
    document.querySelector('[data-testid="app-header"]')?.getBoundingClientRect().height ?? null,
}))

await browser.close()
writeFileSync(OUT, `${JSON.stringify(results, null, 2)}\n`)
console.log(`wrote ${OUT}`)
console.log(
  JSON.stringify(
    {
      desktop1440: results.desktop1440,
      desktop1024: results.desktop1024,
      home1440: results.home1440,
      mobile390: {
        shell: results.mobile390.shell,
        topBar: results.mobile390.topBar,
        tabBar: results.mobile390.tabBar,
        tabs: results.mobile390.tabs,
        order: results.mobile390.order,
        cells: results.mobile390.cells,
        dots: results.mobile390.dots,
        docOverflow: results.mobile390.docOverflow,
      },
      deepLink: results.deepLink,
      sectionMobileTitle: results.sectionMobile.title,
      sectionMobileTitleFont: results.sectionMobile.titleFont,
      mobile360: {
        order: results.mobile360.order,
        cells: results.mobile360.cells,
        docOverflow: results.mobile360.docOverflow,
      },
      boundary767: results.boundary767,
      boundary768: results.boundary768,
      consoleErrors: results.consoleErrors,
      pageErrors: results.pageErrors,
    },
    null,
    2,
  ),
)
