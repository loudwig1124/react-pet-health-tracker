/**
 * t28 review probe (extra) — the overlays the mobile phases did not convert:
 * the Journal editor sheet, a centred pet-form dialog, the Profile sample-data
 * switch; plus the frozen-band last-link pin at 1440.
 *
 * Run: PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t28-probe-extra.mjs
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'

import { chromium } from '@playwright/test'

const BASE = process.env.BASE ?? 'http://127.0.0.1:4701'
const OUT = path.resolve(process.cwd(), 'docs/build/evidence/t28-probe-extra.json')
const results = { task: 't28-review-mobile-overlays', occurredAt: new Date().toISOString() }

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('pageerror', (error) => {
  results.pageErrors = [...(results.pageErrors ?? []), String(error)]
})

// Seed the demo household.
await page.goto(BASE + '/')
await page.getByTestId('first-run').waitFor({ state: 'visible', timeout: 30_000 })
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor({ state: 'visible', timeout: 30_000 })
await page.getByTestId('dashboard-counters').waitFor({ state: 'visible', timeout: 20_000 })

// Frozen band at 1440 (the t13 pin).
await page.goto(BASE + '/pets/demo-pet-bella/vaccinations')
await page.getByTestId('vaccinations-table').waitFor({ state: 'visible', timeout: 20_000 })
await page.waitForTimeout(400)
results.band1440 = await page.evaluate(() => {
  const nav = document.querySelector('[data-testid="topnav"]')
  const links = [...(nav?.querySelectorAll('a') ?? [])]
  const last = links[links.length - 1]
  const header = document.querySelector('[data-testid="app-header"]')
  return {
    headerHeight: header?.getBoundingClientRect().height ?? null,
    lastLinkRight: last?.getBoundingClientRect().right ?? null,
    lastLinkTestId: last?.getAttribute('data-testid') ?? null,
    links: links.map((link) => link.getAttribute('data-testid')),
  }
})

// Journal editor on a phone: the pre-existing sheet, not DialogSheetContent.
await page.setViewportSize({ width: 390, height: 844 })
await page.goto(BASE + '/journal')
await page.getByTestId('journal-feed').waitFor({ state: 'visible', timeout: 20_000 })
await page.getByTestId('journal-add-header').click()
await page.getByTestId('journal-sheet').waitFor({ state: 'visible', timeout: 10_000 })
await page.waitForTimeout(300)
results.journalSheet390 = await page.evaluate(() => {
  const sheet = document.querySelector('[data-testid="journal-sheet"]')
  const save = document.querySelector('[data-testid="journal-save"]')
  const textarea = document.querySelector('[data-testid="journal-editor"] textarea')
  const r = sheet?.getBoundingClientRect()
  const saveRect = save?.getBoundingClientRect()
  const textareaRect = textarea?.getBoundingClientRect()
  const style = sheet === null ? null : getComputedStyle(sheet)
  return {
    sheet: r
      ? {
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        }
      : null,
    side: sheet?.getAttribute('data-side') ?? null,
    isBottomSheet: sheet?.getAttribute('data-sheet') ?? null,
    overflowY: style?.overflowY ?? null,
    paddingBottom: style?.paddingBottom ?? null,
    save: saveRect
      ? {
          left: saveRect.left,
          top: saveRect.top,
          right: saveRect.right,
          bottom: saveRect.bottom,
          width: saveRect.width,
          height: saveRect.height,
        }
      : null,
    textarea: textareaRect ? { width: textareaRect.width, height: textareaRect.height } : null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
  }
})
await page.keyboard.press('Escape')

// A centred dialog that was not converted (Pet edit from the Pets cards).
await page.goto(BASE + '/pets')
await page.getByTestId('pets-cards').waitFor({ state: 'visible', timeout: 20_000 })
const edit = page.locator('[data-testid^="pet-edit-"]').first()
await edit.click()
await page.getByTestId('pet-form').waitFor({ state: 'visible', timeout: 10_000 })
await page.waitForTimeout(250)
results.petForm390 = await page.evaluate(() => {
  const dialog = document.querySelector('[data-testid="pet-form"]')
  const r = dialog?.getBoundingClientRect()
  return {
    dialog: r
      ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
      : null,
    slot: dialog?.getAttribute('data-slot') ?? null,
    sheetAttr: dialog?.getAttribute('data-sheet') ?? null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
  }
})
await page.keyboard.press('Escape')

// Profile sample-data switch (documented sub-44 exception).
await page.goto(BASE + '/profile')
await page.getByTestId('settings-sample-toggle').waitFor({ state: 'visible', timeout: 20_000 })
await page.waitForTimeout(300)
results.sampleSwitch390 = await page.evaluate(() => {
  const control = document.querySelector('[data-testid="settings-sample-toggle"]')
  const row = control?.closest('div')
  const controlRect = control?.getBoundingClientRect()
  const rowRect = row?.getBoundingClientRect()
  return {
    controlRole: control?.getAttribute('role') ?? control?.tagName ?? null,
    control: controlRect
      ? {
          width: controlRect.width,
          height: controlRect.height,
          left: controlRect.left,
          top: controlRect.top,
        }
      : null,
    row: rowRect ? { width: rowRect.width, height: rowRect.height } : null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
  }
})

await browser.close()
writeFileSync(OUT, `${JSON.stringify(results, null, 2)}\n`)
console.log(JSON.stringify(results, null, 2))
