// t21 evidence probe: the Home calendar's month arrows (and the shared
// Appointments-page calendar's arrows) are overlapped by the month caption, so
// pointer clicks never reach them; keyboard activation works.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4581'
const OUT = 'docs/build/evidence/t21-month-nav.json'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(20000)
await page.goto(`${BASE}/`)
await page.getByTestId('first-run').waitFor()
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor()
await page.getByTestId('home-calendar').waitFor()
await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
await page.waitForTimeout(600)

async function audit(scope, selector, file) {
  const calendar = page.locator(selector)
  const before = await calendar.getAttribute('data-month')
  const hits = await page.evaluate((sel) => {
    const cal = document.querySelector(sel)
    return [...(cal?.querySelectorAll('button') ?? [])]
      .filter((button) => /Go to the/.test(button.getAttribute('aria-label') ?? ''))
      .map((button) => {
        const rect = button.getBoundingClientRect()
        const hit = document.elementFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2)
        return {
          label: button.getAttribute('aria-label'),
          box: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
          hit: hit === null ? null : `${hit.tagName}.${String(hit.className).slice(0, 100)}`,
          hitText: hit?.textContent?.trim().slice(0, 30) ?? null,
        }
      })
  }, selector)
  let pointerClicked = false
  try {
    await page.getByRole('button', { name: 'Go to the Next Month' }).first().click({ timeout: 2500 })
    pointerClicked = true
  } catch {
    pointerClicked = false
  }
  await page.waitForTimeout(400)
  const afterPointer = await calendar.getAttribute('data-month')
  await page.getByRole('button', { name: 'Go to the Next Month' }).first().focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(400)
  const afterKeyboard = await calendar.getAttribute('data-month')
  await page.screenshot({ path: file, animations: 'disabled' })
  return { scope, selector, before, hits, pointerClicked, afterPointer, afterKeyboard }
}

const results = []
results.push(await audit('home', '[data-testid="home-calendar"] [data-testid="appointments-calendar"]', 'docs/build/shots/t21-month-nav-home-1440.png'))
await page.goto(`${BASE}/appointments?view=calendar`)
await page.getByTestId('appointments-calendar').waitFor()
await page.waitForTimeout(600)
results.push(await audit('appointments', '[data-testid="appointments-calendar"]', 'docs/build/shots/t21-month-nav-appointments-1440.png'))
fs.writeFileSync(OUT, JSON.stringify({ task: 't21-month-nav-probe', capturedAt: new Date().toISOString(), base: BASE, results }, null, 2) + '\n')
console.log(JSON.stringify(results, null, 2))
await browser.close()
