import { chromium } from '@playwright/test'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4601'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(20000)
await page.goto(`${BASE}/`)
await page.getByTestId('first-run').waitFor()
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor()
await page.getByTestId('dashboard-overview').waitFor()
await page.getByTestId('home-calendar').waitFor()
await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
await page.waitForTimeout(600)
const facts = await page.evaluate(() => {
  const box = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top*10)/10, bottom: Math.round(r.bottom*10)/10, height: Math.round(r.height*10)/10, left: Math.round(r.left*10)/10 } }
  return {
    greeting: box('[data-testid="dashboard-greeting-row"]'),
    counters: box('[data-testid="dashboard-counters"]'),
    quickLog: box('[data-testid="quick-log"]'),
    row1: box('[data-testid="dashboard-appointments-row"]'),
    calendarCard: box('[data-testid="home-calendar"]'),
    calendarRoot: box('[data-testid="home-calendar"] [data-testid="appointments-calendar"]'),
    nextArrow: (() => { const b = [...document.querySelectorAll('[data-testid="home-calendar"] button')].find((x) => x.getAttribute('aria-label') === 'Go to the Next Month'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } })(),
    bodyHeight: document.body.scrollHeight,
    scrollbar: window.innerWidth - document.documentElement.clientWidth,
  }
})
console.log(JSON.stringify(facts, null, 1))
await browser.close()
