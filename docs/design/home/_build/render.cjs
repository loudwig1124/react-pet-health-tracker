/**
 * Renders the Home concept mockups to PNG.
 *
 *   node docs/design/home/_build/render.cjs [concept-id ...]
 *
 * Playwright + Chromium are the repo's own dev dependencies/browsers, so this
 * works offline: no CDN, no webfont, no network. Shots are the viewport, never
 * a full-page capture, so each PNG is exactly the requested width.
 */
const fs = require('fs')
const path = require('path')
const { pathToFileURL } = require('url')

process.env.PLAYWRIGHT_BROWSERS_PATH = '0'

const REPO = path.resolve(__dirname, '../../../..')
const CHROMIUM = path.join(REPO, 'node_modules/.pnpm/playwright@1.65.1/node_modules/playwright')
const { chromium } = require(CHROMIUM)

const CONCEPTS = [
  { id: 'kpi-trends', hover: '.attention-row' },
  { id: 'week-agenda', hover: '.day[data-day="fri"] .visit-chip' },
  { id: 'pet-grid', hover: '.pet-card[data-pet="nala"]' },
]

const requested = process.argv.slice(2)
const selected = CONCEPTS.filter((concept) => requested.length === 0 || requested.includes(concept.id))

async function shoot(browser, { concept, name, width, height, query, hover }) {
  const dir = path.resolve(__dirname, '..', concept.id)
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  })
  await page.goto(`${pathToFileURL(path.join(dir, 'index.html')).href}?${query}`, {
    waitUntil: 'load',
  })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(120)
  if (hover) {
    await page.hover(hover)
    await page.waitForTimeout(160)
  }
  const target = path.join(dir, 'screenshots', `${name}.png`)
  await page.screenshot({ path: target, type: 'png' })
  await page.close()
  console.log(`rendered ${path.relative(REPO, target)}`)
}

;(async () => {
  const browser = await chromium.launch()
  try {
    for (const concept of selected) {
      await shoot(browser, { concept, name: `home-${concept.id}-1440-light`, width: 1440, height: 900, query: 'theme=light' })
      await shoot(browser, { concept, name: `home-${concept.id}-1440-dark`, width: 1440, height: 900, query: 'theme=dark' })
      await shoot(browser, { concept, name: `home-${concept.id}-1024-light`, width: 1024, height: 900, query: 'theme=light' })
      await shoot(browser, { concept, name: `home-${concept.id}-empty-1440-light`, width: 1440, height: 900, query: 'theme=light&state=empty' })
      await shoot(browser, { concept, name: `home-${concept.id}-hover-1440-light`, width: 1440, height: 900, query: 'theme=light', hover: concept.hover })
    }
  } finally {
    await browser.close()
  }
})()
