import { chromium } from '@playwright/test'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4641'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(20000)
await page.goto(`${BASE}/`)
await page.getByTestId('first-run').waitFor()
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor()
await page.goto(`${BASE}/pets/demo-pet-bella/vaccinations`)
await page.getByTestId('vaccinations-table').waitFor()
await page.waitForTimeout(500)
const facts = await page.evaluate(() => {
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top*10)/10, left: Math.round(r.left*10)/10, width: Math.round(r.width*10)/10, height: Math.round(r.height*10)/10 } }
  const table = document.querySelector('[data-testid="vaccinations-table"]')
  const chain = []
  let node = table
  for (let i = 0; i < 5 && node; i++) { chain.push({ tag: node.tagName.toLowerCase(), cls: String(node.className).slice(0, 80), box: box(node) }); node = node.parentElement }
  return {
    head: box(document.querySelector('[data-testid="page-head"]')),
    secondary: box(document.querySelector('[data-testid="page-secondary"]')),
    controls: box(document.querySelector('[data-testid="page-controls"]')),
    table: box(table),
    chain,
    tableScroll: table ? { scrollWidth: table.scrollWidth, clientWidth: table.clientWidth } : null,
  }
})
console.log(JSON.stringify(facts, null, 1))
await browser.close()
