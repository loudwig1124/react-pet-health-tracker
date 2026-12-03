// t6 probe: what the approved mockup's 24 px head→secondary gap would cost.
// Runtime-only class toggles on the rendered page; no app code is changed.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4453'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
page.setDefaultTimeout(25000)
await page.goto(`${BASE}/`)
await page.getByTestId('first-run').waitFor()
await page.getByTestId('first-run-sample').click()
await page.getByTestId('app-shell').waitFor()
await page.getByTestId('dashboard-counters').waitFor()
await page.waitForTimeout(400)
const out = {}
for (const [section, ready] of [['vaccinations', 'vaccinations-table'], ['appointments', 'appointments-table']]) {
  await page.goto(`${BASE}/pets/demo-pet-bella/${section}`)
  await page.getByTestId(ready).waitFor()
  await page.waitForTimeout(350)
  out[section] = await page.evaluate((tableId) => {
    const q = (selector) => document.querySelector(selector)
    const round = (value) => Math.round(value * 10) / 10
    const title = q('[data-testid="page-title"]')
    const head = q('[data-testid="page-head"]')
    const secondary = q('[data-testid="page-secondary"]')
    const table = q(`[data-testid="${tableId}"]`)
    const card = table.closest('div.rounded-xl') ?? table
    const identity = title.parentElement
    const group = head.parentElement
    const read = () => ({
      headHeight: round(head.getBoundingClientRect().height),
      headBottom: round(head.getBoundingClientRect().bottom),
      secondaryTop: round(secondary.getBoundingClientRect().top),
      headToSecondary: round(secondary.getBoundingClientRect().top - head.getBoundingClientRect().bottom),
      tableTop: round(card.getBoundingClientRect().top),
      groupGap: getComputedStyle(group).rowGap,
      identityGap: getComputedStyle(identity).rowGap,
    })
    const states = { current: read() }
    // 1) only the head/secondary wrapper gap: 8 -> 16
    group.style.rowGap = '16px'
    states.wrapperGap16 = read()
    // 2) wrapper gap 8 -> 24 (approved mockup's head->secondary gap)
    group.style.rowGap = '24px'
    states.wrapperGap24 = read()
    // 3) mockup exact: wrapper 24 + title->meta 4 -> 8
    identity.style.rowGap = '8px'
    states.mockupExact = read()
    group.style.rowGap = ''
    identity.style.rowGap = ''
    return states
  }, ready)
  console.log(section, JSON.stringify(out[section], null, 1))
}
fs.writeFileSync('docs/build/evidence/t6-gap-hypothetical.json', JSON.stringify(out, null, 2) + '\n')
await browser.close()
