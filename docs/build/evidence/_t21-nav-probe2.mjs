import { chromium } from '@playwright/test'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4581'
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
const calendar = page.locator('[data-testid="home-calendar"] [data-testid="appointments-calendar"]')
const next = page.locator('[data-testid="home-calendar"] button[aria-label="Go to the Next Month"]')
console.log('Home before:', await calendar.getAttribute('data-month'))
// Keyboard activation
await next.focus()
await page.keyboard.press('Enter')
await page.waitForTimeout(500)
console.log('Home after keyboard Enter:', await calendar.getAttribute('data-month'))
// elementFromPoint at both buttons
const hits = await page.evaluate(() => {
  const cal = document.querySelector('[data-testid="home-calendar"] [data-testid="appointments-calendar"]')
  const btns = [...cal.querySelectorAll('button')].filter((b) => /Go to the/.test(b.getAttribute('aria-label') ?? ''))
  return btns.map((b) => {
    const r = b.getBoundingClientRect()
    const el = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)
    return { label: b.getAttribute('aria-label'), box: { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, hit: el ? `${el.tagName}.${String(el.className).slice(0, 80)}` : null }
  })
})
console.log('Home hits:', JSON.stringify(hits, null, 1))
// Appointments page calendar
await page.goto(`${BASE}/appointments?view=calendar`)
await page.getByTestId('appointments-calendar').waitFor()
await page.waitForTimeout(600)
const apptCalendar = page.locator('[data-testid="appointments-calendar"]')
console.log('Appointments before:', await apptCalendar.getAttribute('data-month'))
const apptHits = await page.evaluate(() => {
  const cal = document.querySelector('[data-testid="appointments-calendar"]')
  const btns = [...cal.querySelectorAll('button')].filter((b) => /Go to the/.test(b.getAttribute('aria-label') ?? ''))
  return btns.map((b) => {
    const r = b.getBoundingClientRect()
    const el = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)
    return { label: b.getAttribute('aria-label'), box: { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, hit: el ? `${el.tagName}.${String(el.className).slice(0, 80)}` : null }
  })
})
console.log('Appointments hits:', JSON.stringify(apptHits, null, 1))
const apptNext = page.locator('[data-testid="appointments-calendar"] button[aria-label="Go to the Next Month"]')
try {
  await apptNext.click({ timeout: 2500 })
  await page.waitForTimeout(500)
  console.log('Appointments after pointer click:', await apptCalendar.getAttribute('data-month'))
} catch (error) {
  console.log('Appointments pointer click failed:', String(error).split('\n')[0])
}
await apptNext.focus()
await page.keyboard.press('Enter')
await page.waitForTimeout(500)
console.log('Appointments after keyboard Enter:', await apptCalendar.getAttribute('data-month'))
await browser.close()
