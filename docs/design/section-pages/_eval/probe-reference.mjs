// Live-app reference for the section-page review.
//
// The owner's problem statement describes the current Appointments page from
// memory; this probe re-measures the shipped build instead, so the review can
// compare each variant against today's real page with numbers.
//
// Requires the production build (`dist/`) and a preview server:
//   pnpm preview --port 4818 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node _eval/probe-reference.mjs
//
// Writes _eval/reference/live-app-<page>-<width>-light.png + reference-app.json.
// Mockup rule: read-only against the app; no src edits, no dependencies.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(here, 'reference')
fs.mkdirSync(outDir, { recursive: true })
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4818'

const browser = await chromium.launch()
const report = { base: BASE, capturedAt: new Date().toISOString(), pages: {} }

async function seed(page) {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  if (await page.getByTestId('first-run-sample').count()) {
    await page.getByTestId('first-run-sample').click()
    await page.getByTestId('app-shell').waitFor({ timeout: 20_000 })
    await page.getByTestId('sidebar-pets').waitFor({ timeout: 20_000 })
    await page.waitForTimeout(400)
  }
  // The sample household is the only source of the 8-dose Bella content.
  const pets = await page.locator('[data-testid^="sidebar-pet-"]').count()
  if (pets !== 6) throw new Error(`expected the 6-pet demo household, found ${pets}`)
  await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'light'))
}

const MEASURE = () => {
  const round = (v) => Math.round(v * 10) / 10
  const rect = (el) => {
    if (!el) return null
    const box = el.getBoundingClientRect()
    return {
      left: round(box.left),
      top: round(box.top),
      right: round(box.right),
      bottom: round(box.bottom),
      width: round(box.width),
      height: round(box.height),
    }
  }
  const style = (el) => (el ? getComputedStyle(el) : null)
  const byTestId = (id) => document.querySelector(`[data-testid="${id}"]`)
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null)
  const pageRoot = byTestId('app-content').firstElementChild.firstElementChild
  const card = pageRoot.querySelector('[data-testid="vaccinations-table"], [data-testid="appointments-table"]')?.closest('div[class*="rounded-xl"]')
  const table = pageRoot.querySelector('table')
  const rows = table.querySelectorAll('tbody tr')
  return {
    page: location.pathname,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    band: { ...rect(byTestId('app-header')), textWithoutH1: text(byTestId('app-header'))?.replace('Bella', '').slice(0, 80) },
    bandBottomY: round(byTestId('app-header').getBoundingClientRect().bottom),
    sidebar: rect(byTestId('app-sidebar')),
    visibleTitle: (() => {
      const h1 = byTestId('page-title')
      if (!h1) return null
      const box = h1.getBoundingClientRect()
      return { ...rect(h1), text: text(h1), srOnly: box.width <= 1 || box.height <= 1, fontSize: style(h1).fontSize }
    })(),
    toolbar: {
      box: rect(byTestId('page-toolbar')),
      meta: rect(byTestId('page-meta')),
      actions: rect(byTestId('page-actions')),
      primary: rect(byTestId('vaccination-add') ?? byTestId('appointment-book')),
    },
    secondary: (() => {
      const count = byTestId('vaccinations-count') ?? byTestId('appointments-count')
      return { box: rect(count?.parentElement), count: rect(count), countText: text(count) }
    })(),
    card: rect(card),
    table: rect(table),
    headerRow: rect(table.querySelector('thead tr')),
    firstRow: rect(rows[0]),
    rowCount: rows.length,
    content: { ...rect(byTestId('app-content')), padding: style(byTestId('app-content')).padding },
    documentScrollWidth: document.documentElement.scrollWidth,
  }
}

for (const [pageKey, pathname] of [
  ['vaccinations', '/pets/demo-pet-bella/vaccinations'],
  ['appointments', '/pets/demo-pet-bella/appointments'],
]) {
  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    await seed(page)
    await page.goto(BASE + pathname, { waitUntil: 'networkidle' })
    await page.waitForTimeout(400)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const metrics = await page.evaluate(MEASURE)
    const file = path.join(outDir, `live-app-${pageKey}-${width}-light.png`)
    await page.screenshot({ path: file, animations: 'disabled' })
    report.pages[`${pageKey}-${width}`] = {
      ...metrics,
      screenshot: path.relative(here, file),
    }
    console.log(
      `${pageKey} ${width}: band.bottom=${metrics.bandBottomY} toolbar=${JSON.stringify(metrics.toolbar.box)} ` +
        `secondary=${JSON.stringify(metrics.secondary.box)} card.top=${metrics.card.top} rows=${metrics.rowCount}`,
    )
    await page.close()
  }
}

await browser.close()
fs.writeFileSync(path.join(here, 'reference-app.json'), JSON.stringify(report, null, 2) + '\n')
console.log('wrote _eval/reference-app.json')
