/**
 * t34 review probe — independent re-measure of the t33 repair
 * (build 02:21:38) on the current dist: the B-01 Add/Edit pet bottom sheet at
 * 390/360 with the safe-area ceiling, the centred desktop surface, and the
 * desktop anchors that must stay at the pre-mobile values.
 *
 * Run: PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t34-probe.mjs
 * (serves pet-health-react/dist through /tmp/t34_server.py on port 4702)
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'

import { chromium } from '@playwright/test'

const BASE = process.env.BASE ?? 'http://127.0.0.1:4702'
const OUT = path.resolve(process.cwd(), 'docs/build/evidence/t34-probe.json')
const results = { task: 't34-review-mobile-repair', occurredAt: new Date().toISOString() }

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('pageerror', (error) => {
  results.pageErrors = [...(results.pageErrors ?? []), String(error)]
})

const measureDesktop = () =>
  page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height }
    }
    const title = document.querySelector('[data-testid="page-title"]')
    const titleStyle = title === null ? null : getComputedStyle(title)
    const table = document.querySelector('[data-testid="vaccinations-table"]')
    let card = table
    while (card !== null && !String(card.className ?? '').includes('rounded-xl')) {
      card = card.parentElement
    }
    const navLinks = [...document.querySelectorAll('[data-testid="topnav"] a')]
    return {
      header: box('[data-testid="app-header"]'),
      sidebar: box('[data-testid="app-sidebar"]'),
      pageHead: box('[data-testid="page-head"]'),
      title: { box: box('[data-testid="page-title"]'), font: titleStyle?.fontSize ?? null, lineHeight: titleStyle?.lineHeight ?? null, weight: titleStyle?.fontWeight ?? null },
      action: box('[data-testid="page-actions"]'),
      tableCardTop: card === null ? null : card.getBoundingClientRect().top,
      navLastRight: navLinks.length === 0 ? null : navLinks[navLinks.length - 1]?.getBoundingClientRect().right ?? null,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })

async function openPetForm() {
  await page.goto(BASE + '/pets')
  await page
    .getByTestId('pets-cards')
    .or(page.getByTestId('pets-table'))
    .waitFor({ state: 'visible', timeout: 20_000 })
  await page.locator('[data-testid^="pet-edit-"]').first().click()
  await page.getByTestId('pet-form').waitFor({ state: 'visible', timeout: 10_000 })
  await page.waitForTimeout(350)
}

const measureForm = () =>
  page.evaluate(() => {
    const box = (element) => {
      if (element === null) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return { top: +rect.top.toFixed(2), bottom: +rect.bottom.toFixed(2), left: +rect.left.toFixed(2), right: +rect.right.toFixed(2), width: +rect.width.toFixed(2), height: +rect.height.toFixed(2) }
    }
    const form = document.querySelector('[data-testid="pet-form"]')
    const sheet = document.querySelector('[data-sheet="bottom"]')
    const dialog = document.querySelector('[data-slot="dialog-content"]')
    const surface = sheet ?? dialog ?? form
    const style = surface === null ? null : getComputedStyle(surface)
    const footer = form?.querySelector('[data-slot="dialog-footer"]') ?? null
    const close = form?.querySelector('[data-slot="dialog-close"], [data-slot="sheet-close"]') ?? null
    const controls = [...(form?.querySelectorAll('input, select, textarea, button') ?? [])].map((control) => {
      const rect = control.getBoundingClientRect()
      return {
        tag: control.tagName,
        text: (control.textContent ?? '').trim().slice(0, 16),
        top: +rect.top.toFixed(1),
        bottom: +rect.bottom.toFixed(1),
        height: +rect.height.toFixed(1),
      }
    })
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      sheet: box(sheet),
      dialog: box(dialog),
      form: box(form),
      surfaceOverflowY: style?.overflowY ?? null,
      surfaceMaxHeight: style?.maxHeight ?? null,
      surfaceHeight: box(surface)?.height ?? null,
      scrollHeight: surface?.scrollHeight ?? null,
      clientHeight: surface?.clientHeight ?? null,
      footer: box(footer),
      footerPosition: footer === null ? null : getComputedStyle(footer).position,
      close: box(close),
      clippedControls: controls.filter((control) => control.top < 0 || control.bottom > window.innerHeight),
      controls40: controls.filter((control) => control.height < 40).length,
      sheetCount: document.querySelectorAll('[data-sheet="bottom"]').length,
      dialogCount: document.querySelectorAll('[data-slot="dialog-content"]').length,
    }
  })

// Seed the demo household.
await page.goto(BASE + '/')
await page.getByTestId('first-run').waitFor({ state: 'visible', timeout: 30_000 })
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor({ state: 'visible', timeout: 30_000 })
await page.getByTestId('dashboard-counters').waitFor({ state: 'visible', timeout: 20_000 })

// Desktop anchors (pre-mobile values) at 1440 and 1024.
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto(BASE + '/pets/demo-pet-bella/vaccinations')
await page.getByTestId('vaccinations-table').waitFor({ state: 'visible', timeout: 20_000 })
await page.waitForTimeout(450)
results.desktop1440 = await measureDesktop()

await page.setViewportSize({ width: 1024, height: 768 })
await page.goto(BASE + '/pets/demo-pet-bella/vaccinations')
await page.getByTestId('vaccinations-table').waitFor({ state: 'visible', timeout: 20_000 })
await page.waitForTimeout(350)
results.desktop1024 = await measureDesktop()

// B-01 at 390: the Add/Edit pet form must be the bottom sheet.
await page.setViewportSize({ width: 390, height: 844 })
await openPetForm()
results.petForm390 = await measureForm()

// B-01 at 360: sheet fits, scrolls, footer/close visible.
await page.setViewportSize({ width: 360, height: 800 })
await openPetForm()
results.petForm360 = await measureForm()

// Safe-area consumer: the ceiling must drop by exactly the injected top inset.
await page.evaluate(() => {
  document.documentElement.style.setProperty('--safe-top', '20px')
})
await page.waitForTimeout(120)
results.petForm360Safe20 = await measureForm()
await page.evaluate(() => {
  document.documentElement.style.removeProperty('--safe-top')
})
await page.keyboard.press('Escape')

// Desktop 1440/1024: the same form is the centred dialog, still inside the viewport.
await page.setViewportSize({ width: 1440, height: 900 })
await openPetForm()
results.petFormDesktop1440 = await measureForm()
await page.keyboard.press('Escape')
await page.setViewportSize({ width: 1024, height: 768 })
await openPetForm()
results.petFormDesktop1024 = await measureForm()
await page.keyboard.press('Escape')

await browser.close()
writeFileSync(OUT, `${JSON.stringify(results, null, 2)}\n`)
const brief = (entry) => ({
  viewport: entry.viewport,
  sheet: entry.sheet,
  dialog: entry.dialog,
  surfaceOverflowY: entry.surfaceOverflowY,
  surfaceMaxHeight: entry.surfaceMaxHeight,
  scrollHeight: entry.scrollHeight,
  clientHeight: entry.clientHeight,
  footer: entry.footer,
  footerPosition: entry.footerPosition,
  close: entry.close,
  clippedControls: entry.clippedControls?.length,
  sheetCount: entry.sheetCount,
  dialogCount: entry.dialogCount,
})
console.log(JSON.stringify({
  desktop1440: { header: results.desktop1440.header?.height, sidebar: results.desktop1440.sidebar?.width, head: results.desktop1440.pageHead, title: results.desktop1440.title, actionRight: results.desktop1440.action?.right, tableCardTop: results.desktop1440.tableCardTop, navLastRight: results.desktop1440.navLastRight },
  desktop1024: { header: results.desktop1024.header?.height, sidebar: results.desktop1024.sidebar?.width, head: results.desktop1024.pageHead, actionRight: results.desktop1024.action?.right, tableCardTop: results.desktop1024.tableCardTop },
  petForm390: brief(results.petForm390),
  petForm360: brief(results.petForm360),
  petForm360Safe20: brief(results.petForm360Safe20),
  petFormDesktop1440: brief(results.petFormDesktop1440),
  petFormDesktop1024: brief(results.petFormDesktop1024),
  pageErrors: results.pageErrors ?? [],
}, null, 2))
