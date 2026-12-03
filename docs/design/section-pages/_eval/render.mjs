// Evaluator render pass for the section-page mockups (V1/V2/V3).
//
// Renders every mockup from file:// — never reuses a designer PNG. States:
//   pages  : vaccinations, appointments
//   frames : 1440×900, 1024×768, 900×800 (900 is the extra collapse probe)
//   themes : light, dark
// 3 variants × 2 pages × 3 frames × 2 themes = 36 exact-viewport PNGs.
//
// Also records: the HTML sha256 that was rendered, external network requests,
// page errors, console errors, scroll widths and the screenshot's real pixel
// size, so the measure/compare steps can be tied to one artifact set.
//
// Run: PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/render.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const sectionRoot = path.resolve(here, '..')
const outRoot = path.join(here, 'frames')
const reportPath = path.join(here, 'render-report.json')

const VARIANTS = [
  { id: 'v1', dir: 'v1-page-head', label: 'V1 page head', pageParam: 'page' },
  { id: 'v2', dir: 'v2-toolbar', label: 'V2 unified toolbar', pageParam: 'page' },
  { id: 'v3', dir: 'v3-content-first', label: 'V3 content-first', pageParam: 'screen' },
]
const PAGES = ['vaccinations', 'appointments']
const FRAMES = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 900, height: 800 },
]
const THEMES = ['light', 'dark']

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')

function pngSize(file) {
  const buffer = fs.readFileSync(file)
  if (buffer.toString('ascii', 1, 4) !== 'PNG') throw new Error(`${file} is not a PNG`)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

const browser = await chromium.launch()
const report = {
  generatedAt: new Date().toISOString(),
  browser: `Playwright ${(await import('@playwright/test/package.json', { with: { type: 'json' } })).default.version} · Chromium ${browser.version()}`,
  deviceScaleFactor: 1,
  sourceHtml: {},
  variants: {},
  failures: [],
}

for (const variant of VARIANTS) {
  const htmlPath = path.join(sectionRoot, variant.dir, 'index.html')
  const htmlSha = sha256(htmlPath)
  const htmlStat = fs.statSync(htmlPath)
  report.sourceHtml[variant.dir] = {
    file: path.relative(sectionRoot, htmlPath),
    sha256: htmlSha,
    bytes: htmlStat.size,
    mtime: htmlStat.mtime.toISOString(),
  }
  report.variants[variant.id] = { label: variant.label, dir: variant.dir, htmlSha256: htmlSha, states: {} }
}

for (const variant of VARIANTS) {
  const htmlPath = path.join(sectionRoot, variant.dir, 'index.html')
  const fileUrl = pathToFileURL(htmlPath).href

  for (const pageId of PAGES) {
    for (const frame of FRAMES) {
      for (const theme of THEMES) {
        const stateId = `${pageId}-${frame.width}x${frame.height}-${theme}`
        const dir = path.join(outRoot, variant.id)
        fs.mkdirSync(dir, { recursive: true })
        const shotPath = path.join(dir, `${stateId}.png`)

        const context = await browser.newContext({
          viewport: { width: frame.width, height: frame.height },
          deviceScaleFactor: 1,
        })
        const page = await context.newPage()
        const externalRequests = []
        const pageErrors = []
        const consoleErrors = []
        page.on('request', (request) => {
          const url = request.url()
          if (!url.startsWith('file:') && !url.startsWith('data:') && !url.startsWith('blob:')) {
            externalRequests.push(url)
          }
        })
        page.on('pageerror', (error) => pageErrors.push(String(error)))
        page.on('console', (message) => {
          if (message.type() === 'error') consoleErrors.push(message.text())
        })

        const query = `?${variant.pageParam}=${pageId}${theme === 'dark' ? '&theme=dark' : ''}`
        await page.goto(fileUrl + query, { waitUntil: 'load' })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.evaluate(() => document.fonts.ready)
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        await page.screenshot({ path: shotPath, animations: 'disabled' })
        const dims = pngSize(shotPath)
        const dom = await page.evaluate(() => ({
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
          darkClass: document.documentElement.classList.contains('dark'),
          bodyBackground: getComputedStyle(document.body).backgroundColor,
          title: document.title,
          visibleSections: [...document.querySelectorAll('[data-page-panel], section[data-screen], section[data-page]')]
            .filter((el) => {
              const style = getComputedStyle(el)
              return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null
            })
            .map((el) => el.getAttribute('data-page-panel') ?? el.getAttribute('data-screen') ?? el.getAttribute('data-page')),
          activeNav: [...document.querySelectorAll('.nav-item[aria-current="page"], [data-nav][aria-current="page"]')].map(
            (el) => el.textContent.replace(/\s+/g, ' ').trim(),
          ),
        }))

        const ok =
          dims.width === frame.width &&
          dims.height === frame.height &&
          externalRequests.length === 0 &&
          pageErrors.length === 0 &&
          dom.scrollWidth === frame.width &&
          dom.darkClass === (theme === 'dark') &&
          dom.visibleSections.length === 1 &&
          dom.visibleSections[0] === pageId &&
          dom.activeNav.length === 1

        if (!ok) {
          report.failures.push({ variant: variant.id, state: stateId, reason: 'state check failed', dims, dom, externalRequests, pageErrors })
        }

        report.variants[variant.id].states[stateId] = {
          page: pageId,
          theme,
          viewport: { width: frame.width, height: frame.height },
          screenshot: path.relative(here, shotPath),
          png: dims,
          pngExact: dims.width === frame.width && dims.height === frame.height,
          externalRequests,
          pageErrors,
          consoleErrors,
          dom,
          ok,
        }
        await context.close()
        process.stdout.write(`rendered ${variant.id} ${stateId}${ok ? '' : '  ** CHECK FAILED **'}\n`)
      }
    }
  }
}

await browser.close()
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n')
console.log(`\nwrote ${path.relative(sectionRoot, reportPath)} — failures: ${report.failures.length}`)
