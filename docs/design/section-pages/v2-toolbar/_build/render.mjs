// Render V2 (unified toolbar) from file:// with Playwright/Chromium.
// Exact viewports, deviceScaleFactor 1, reduced motion, no network.
// Build-time only; nothing here is shipped inside the mockup.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const shotsDir = path.join(root, 'screenshots')
fs.mkdirSync(shotsDir, { recursive: true })

const FRAMES = [
  { name: 'vaccinations-1440-light', page: 'vaccinations', width: 1440, height: 900 },
  { name: 'vaccinations-1440-dark', page: 'vaccinations', width: 1440, height: 900, theme: 'dark' },
  { name: 'vaccinations-1024-light', page: 'vaccinations', width: 1024, height: 768 },
  { name: 'appointments-1440-light', page: 'appointments', width: 1440, height: 900 },
  { name: 'appointments-1440-dark', page: 'appointments', width: 1440, height: 900, theme: 'dark' },
  { name: 'appointments-1024-light', page: 'appointments', width: 1024, height: 768 },
]

function pngSize(file) {
  const buffer = fs.readFileSync(file)
  if (buffer.toString('ascii', 1, 4) !== 'PNG') throw new Error(`${file} is not a PNG`)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

const browser = await chromium.launch()
const report = []
const failures = []

for (const frame of FRAMES) {
  const page = await browser.newPage({
    viewport: { width: frame.width, height: frame.height },
    deviceScaleFactor: 1,
  })
  const externalRequests = []
  const pageErrors = []
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith('file://') && !url.startsWith('data:')) externalRequests.push(url)
  })
  page.on('pageerror', (error) => pageErrors.push(String(error)))

  await page.emulateMedia({ reducedMotion: 'reduce' })
  const query = new URLSearchParams({ page: frame.page, theme: frame.theme ?? 'light' })
  const fileUrl = pathToFileURL(path.join(root, 'index.html')).href
  await page.goto(`${fileUrl}?${query}`, { waitUntil: 'load' })
  await page.evaluate(async () => {
    if (document.fonts) await document.fonts.ready
  })
  await page.waitForTimeout(120)

  const metrics = await page.evaluate(() => {
    const active = document.querySelector('[data-screen]:not([hidden])')
    const band = document.querySelector('.band')
    const content = document.querySelector('.content')
    const toolbar = active.querySelector('[data-role="toolbar"]')
    const title = active.querySelector('[data-role="title"]')
    const nav = document.querySelector('.band-nav')
    const bandActions = document.querySelector('.band-actions')
    const lastNav = document.querySelector('.band-nav .nav-item:last-child')
    const box = (el) => {
      const b = el.getBoundingClientRect()
      return {
        left: Math.round(b.left),
        top: Math.round(b.top),
        right: Math.round(b.right),
        bottom: Math.round(b.bottom),
        width: Math.round(b.width),
        height: Math.round(b.height),
      }
    }
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      devicePixelRatio: window.devicePixelRatio,
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      page: active.dataset.screen,
      band: box(band),
      bandBottom: Math.round(band.getBoundingClientRect().bottom),
      content: box(content),
      toolbar: box(toolbar),
      title: box(title),
      titleText: title.textContent.trim(),
      toolbarStyle: {
        display: getComputedStyle(toolbar).display,
        gridTemplateAreas: getComputedStyle(toolbar).gridTemplateAreas,
        rowGap: getComputedStyle(toolbar).rowGap,
        columnGap: getComputedStyle(toolbar).columnGap,
      },
      documentScrollWidth: document.documentElement.scrollWidth,
      nav: {
        box: box(nav),
        scrollWidth: nav.scrollWidth,
        clientWidth: nav.clientWidth,
        lastItemRight: Math.round(lastNav.getBoundingClientRect().right),
        actionsLeft: Math.round(bandActions.getBoundingClientRect().left),
      },
      bandItemsOverlap:
        lastNav.getBoundingClientRect().right > bandActions.getBoundingClientRect().left,
    }
  })

  const pngPath = path.join(shotsDir, `${frame.name}.png`)
  await page.screenshot({ path: pngPath, type: 'png' })

  if (frame.name === 'vaccinations-1024-light') {
    // Close-up of the wrapped toolbar: band + two-line toolbar + table top.
    await page.screenshot({
      path: path.join(shotsDir, 'vaccinations-1024-wrap.png'),
      type: 'png',
      clip: { x: 0, y: 0, width: 1024, height: 260 },
    })
  }

  const size = pngSize(pngPath)
  const issues = []
  if (size.width !== frame.width || size.height !== frame.height) {
    issues.push(`png ${size.width}x${size.height}, expected ${frame.width}x${frame.height}`)
  }
  if (externalRequests.length) issues.push(`external requests: ${externalRequests.join(', ')}`)
  if (pageErrors.length) issues.push(`page errors: ${pageErrors.join(' | ')}`)
  if (metrics.documentScrollWidth > frame.width) {
    issues.push(`document scrollWidth ${metrics.documentScrollWidth} > viewport ${frame.width}`)
  }
  if (metrics.nav.scrollWidth > metrics.nav.clientWidth) {
    issues.push(`band nav overflow ${metrics.nav.scrollWidth - metrics.nav.clientWidth}px`)
  }
  if (metrics.bandItemsOverlap) issues.push('band nav overlaps the band actions')
  if (issues.length) failures.push(`${frame.name}: ${issues.join('; ')}`)

  report.push({ frame: frame.name, ...metrics, png: { ...size }, externalRequests, pageErrors, issues })
  console.log(
    `${frame.name}: ${size.width}x${size.height} page=${metrics.page} theme=${metrics.theme}` +
      ` band=${metrics.band.height} toolbar=${JSON.stringify(metrics.toolbar)}` +
      ` navScroll=${metrics.nav.scrollWidth}/${metrics.nav.clientWidth}` +
      (issues.length ? ` ISSUES=${issues.join(' | ')}` : ''),
  )
  await page.close()
}

await browser.close()

fs.writeFileSync(path.join(here, 'render-report.json'), JSON.stringify(report, null, 2) + '\n')
if (failures.length) {
  console.error(`\nFAILURES (${failures.length}):`)
  for (const failure of failures) console.error(' - ' + failure)
  process.exitCode = 1
} else {
  console.log(`\nAll ${report.length} frames rendered; no external request, no overflow, band fits.`)
}
