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
const info = await page.evaluate(() => {
  const cal = document.querySelector('[data-testid="home-calendar"] [data-testid="appointments-calendar"]')
  const buttons = [...cal.querySelectorAll('button')].map((b) => ({
    label: b.getAttribute('aria-label'),
    box: (() => { const r = b.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } })(),
    style: (() => { const s = getComputedStyle(b); return { pointerEvents: s.pointerEvents, zIndex: s.zIndex, position: s.position } })(),
  })).filter((b) => b.label)
  const caption = cal.querySelector('.rdp-month_caption') ?? cal.querySelector('[class*="month_caption"]')
  const cs = caption === null ? null : getComputedStyle(caption)
  const nav = cal.querySelector('.rdp-nav') ?? cal.querySelector('[class*="nav"]')
  const ns = nav === null ? null : getComputedStyle(nav)
  const hit = buttons[0] ? document.elementFromPoint((buttons[0].box.left + buttons[0].box.right) / 2, (buttons[0].box.top + buttons[0].box.bottom) / 2) : null
  return {
    month: cal.getAttribute('data-month'),
    buttons,
    captionStyle: cs === null ? null : { pointerEvents: cs.pointerEvents, zIndex: cs.zIndex, position: cs.position, display: cs.display },
    navStyle: ns === null ? null : { pointerEvents: ns.pointerEvents, zIndex: ns.zIndex, position: ns.position },
    hitAtPrevButton: hit === null ? null : { tag: hit.tagName, cls: String(hit.className).slice(0, 120) },
  }
})
console.log(JSON.stringify(info, null, 1))
// Try a real mouse click at the previous-month button centre.
const prev = info.buttons.find((b) => /Previous/i.test(b.label ?? ''))
if (prev) {
  await page.mouse.click((prev.box.left + prev.box.right) / 2, (prev.box.top + prev.box.bottom) / 2)
  await page.waitForTimeout(500)
  console.log('after mouse click month:', await page.locator('[data-testid="home-calendar"] [data-testid="appointments-calendar"]').getAttribute('data-month'))
  // Try Playwright's locator click with force.
  try {
    await page.getByRole('button', { name: /Previous/i }).first().click({ timeout: 2000 })
    console.log('locator click worked')
  } catch (error) {
    console.log('locator click failed:', String(error).split('\n')[0])
  }
  await page.waitForTimeout(500)
  console.log('after locator click month:', await page.locator('[data-testid="home-calendar"] [data-testid="appointments-calendar"]').getAttribute('data-month'))
}
await browser.close()
