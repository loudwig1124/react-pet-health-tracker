// t6 probe: the only DOM change on /pets and /profile is a sr-only h1.
// Remove it at runtime and prove the visible layout (and the pixels) are identical.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4451'
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const page = await context.newPage()
page.setDefaultTimeout(25000)
await page.goto(`${BASE}/`)
await page.getByTestId('first-run').waitFor()
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor()
await page.getByTestId('dashboard-counters').waitFor()
await page.waitForTimeout(400)
const out = {}
for (const target of [
  { name: 'pets', path: '/pets', ready: 'pets-table' },
  { name: 'profile', path: '/profile', ready: 'page-toolbar' },
]) {
  await page.goto(`${BASE}${target.path}`)
  await page.getByTestId(target.ready).waitFor()
  await page.waitForTimeout(350)
  const measure = () =>
    page.evaluate(() => {
      const rect = (selector) => {
        const element = document.querySelector(selector)
        if (element === null) return null
        const box = element.getBoundingClientRect()
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height }
      }
      return {
        toolbar: rect('[data-testid="page-toolbar"]'),
        meta: rect('[data-testid="page-meta"]'),
        actions: rect('[data-testid="page-actions"]'),
        firstCard: rect('main [data-testid="pets-table"], main [data-testid="profile-owner"]'),
        h1: rect('[data-testid="page-title"]'),
        h1Position: (() => {
          const h1 = document.querySelector('[data-testid="page-title"]')
          if (h1 === null) return null
          const style = getComputedStyle(h1)
          return { position: style.position, width: style.width, height: style.height, clip: style.clipPath, overflow: style.overflow }
        })(),
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
  const before = await measure()
  await page.screenshot({ path: `docs/build/evidence/_t6-nongoal-${target.name}-with-h1.png`, animations: 'disabled' })
  const removed = await page.evaluate(() => {
    const h1 = document.querySelector('[data-testid="page-title"]')
    if (h1 === null) return false
    h1.remove()
    return true
  })
  const after = await measure()
  await page.screenshot({ path: `docs/build/evidence/_t6-nongoal-${target.name}-without-h1.png`, animations: 'disabled' })
  const visible = (fact) => ({
    toolbar: fact.toolbar,
    meta: fact.meta,
    actions: fact.actions,
    firstCard: fact.firstCard,
    documentOverflow: fact.documentOverflow,
  })
  const equal = JSON.stringify(visible(before)) === JSON.stringify(visible(after))
  const boxesEqual = ['toolbar', 'meta', 'actions', 'firstCard'].every(
    (key) => JSON.stringify(before[key]) === JSON.stringify(after[key]),
  )
  out[target.name] = { removed, equal, boxesEqual, before, after, h1CountAfter: await page.locator('h1').count() }
  console.log(target.name, 'removed', removed, 'visibleLayoutEqual', equal, 'h1 count after', out[target.name].h1CountAfter)
}
fs.writeFileSync('docs/build/evidence/t6-nongoal-invariance.json', JSON.stringify(out, null, 2) + '\n')
await browser.close()
