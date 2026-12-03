/**
 * t28 review probe (forms) — the centred dialogs the mobile phases did not
 * convert: PetFormDialog and OwnerFormDialog at 360×800 and 390×844.
 * Plan 13's DoD: every section usable at 360×800, no clipped control.
 *
 * Run: PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t28-probe-forms.mjs
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'

import { chromium } from '@playwright/test'

const BASE = process.env.BASE ?? 'http://127.0.0.1:4701'
const OUT = path.resolve(process.cwd(), 'docs/build/evidence/t28-probe-forms.json')
const results = { task: 't28-review-mobile-dialogs', occurredAt: new Date().toISOString() }

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 360, height: 800 } })
page.on('pageerror', (error) => {
  results.pageErrors = [...(results.pageErrors ?? []), String(error)]
})

await page.goto(BASE + '/')
await page.getByTestId('first-run').waitFor({ state: 'visible', timeout: 30_000 })
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor({ state: 'visible', timeout: 30_000 })
await page.getByTestId('dashboard-counters').waitFor({ state: 'visible', timeout: 20_000 })

const measureDialog = async (testId) =>
  page.evaluate((id) => {
    const dialog = document.querySelector(`[data-testid="${id}"]`)
    if (dialog === null) {
      return null
    }
    const rect = dialog.getBoundingClientRect()
    const style = getComputedStyle(dialog)
    const controls = [...dialog.querySelectorAll('input, select, textarea, button')].map(
      (element) => {
        const box = element.getBoundingClientRect()
        return {
          tag: element.tagName,
          id: element.getAttribute('id'),
          text: (element.textContent ?? '').trim().slice(0, 24),
          top: box.top,
          bottom: box.bottom,
          height: box.height,
        }
      },
    )
    return {
      rect: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      overflowY: style.overflowY,
      maxHeight: style.maxHeight,
      scrollHeight: dialog.scrollHeight,
      clientHeight: dialog.clientHeight,
      offscreenTop: rect.top < 0,
      offscreenBottom: rect.bottom > window.innerHeight,
      controls: controls.slice(0, 60),
    }
  }, testId)

// Pet edit form at 360×800.
await page.goto(BASE + '/pets')
await page.getByTestId('pets-cards').waitFor({ state: 'visible', timeout: 20_000 })
await page.locator('[data-testid^="pet-edit-"]').first().click()
await page.getByTestId('pet-form').waitFor({ state: 'visible', timeout: 10_000 })
await page.waitForTimeout(250)
results.petForm360 = await measureDialog('pet-form')
await page.keyboard.press('Escape')

// Pet edit form at 390×844 for comparison.
await page.setViewportSize({ width: 390, height: 844 })
await page.goto(BASE + '/pets')
await page.getByTestId('pets-cards').waitFor({ state: 'visible', timeout: 20_000 })
await page.locator('[data-testid^="pet-edit-"]').first().click()
await page.getByTestId('pet-form').waitFor({ state: 'visible', timeout: 10_000 })
await page.waitForTimeout(250)
results.petForm390 = await measureDialog('pet-form')
await page.keyboard.press('Escape')

// Owner form at 360×800.
await page.setViewportSize({ width: 360, height: 800 })
await page.goto(BASE + '/profile')
await page.getByTestId('owner-card').waitFor({ state: 'visible', timeout: 20_000 }).catch(() => {})
const ownerEdit = page.locator('[data-testid^="owner-edit"], [data-testid="owner-edit"]').first()
const ownerCount = await ownerEdit.count()
if (ownerCount > 0) {
  await ownerEdit.click()
  await page.waitForTimeout(400)
  results.ownerForm360 = await page.evaluate(() => {
    const dialog = document.querySelector('[data-slot="dialog-content"]')
    if (dialog === null) {
      return null
    }
    const rect = dialog.getBoundingClientRect()
    return {
      rect: { top: rect.top, bottom: rect.bottom, height: rect.height, width: rect.width },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      offscreenTop: rect.top < 0,
      offscreenBottom: rect.bottom > window.innerHeight,
    }
  })
} else {
  results.ownerForm360 = { skipped: 'no owner-edit trigger found' }
}

await browser.close()
writeFileSync(OUT, `${JSON.stringify(results, null, 2)}\n`)
const brief = (entry) =>
  entry === null
    ? null
    : {
        rect: entry.rect,
        viewport: entry.viewport,
        overflowY: entry.overflowY,
        maxHeight: entry.maxHeight,
        scrollHeight: entry.scrollHeight,
        clientHeight: entry.clientHeight,
        offscreenTop: entry.offscreenTop,
        offscreenBottom: entry.offscreenBottom,
        controls: entry.controls?.filter(
          (control) => control.top < 0 || control.bottom > entry.viewport.height,
        ),
      }
console.log(
  JSON.stringify(
    { petForm360: brief(results.petForm360), petForm390: brief(results.petForm390), ownerForm360: results.ownerForm360 },
    null,
    2,
  ),
)
