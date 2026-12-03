// Render the three nav concepts from file:// with Playwright (Chromium) to
// 1440×900 light/dark home + Bella→Vaccinations, the 1024 rail, and a hover
// still. Verifies every PNG is the expected pixel width and that the page made
// no external request. Build-time only; not shipped inside the mockups.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const navRoot = path.resolve(here, '..')
const directions = fs
  .readdirSync(navRoot)
  .filter((name) => /^\d\d-/.test(name))
  .sort()

const SHOTS = [
  { name: 'home-light-1440', width: 1440, height: 900, query: 'screen=home' },
  { name: 'home-dark-1440', width: 1440, height: 900, query: 'screen=home&theme=dark' },
  { name: 'pet-light-1440', width: 1440, height: 900, query: 'screen=pet' },
  { name: 'pet-dark-1440', width: 1440, height: 900, query: 'screen=pet&theme=dark' },
  { name: 'home-light-1024-rail', width: 1024, height: 768, query: 'screen=home&sidebar=rail' },
  { name: 'home-light-1440-hover', width: 1440, height: 900, query: 'screen=home&hover=appointments' },
]

// The active-state series (t7): Appointments and Vaccinations current on the
// household routes, 1440 light, for the three directions under review.
const ACTIVE_SERIES = {
  '01-title-band': [
    { name: 'active-appointments-1440', width: 1440, height: 900, query: 'screen=home&active=appointments' },
    { name: 'active-vaccinations-1440', width: 1440, height: 900, query: 'screen=home&active=vaccinations' },
  ],
  '02-weight-air': [
    { name: 'active-appointments-1440', width: 1440, height: 900, query: 'screen=home&active=appointments' },
    { name: 'active-vaccinations-1440', width: 1440, height: 900, query: 'screen=home&active=vaccinations' },
  ],
  '04-scope-band': [
    { name: 'active-appointments-1440', width: 1440, height: 900, query: 'screen=home&active=appointments' },
    { name: 'active-vaccinations-1440', width: 1440, height: 900, query: 'screen=home&active=vaccinations' },
  ],
}

// Direction-specific evidence frames. 04 must show 1024 with the sidebar
// expanded as well as the required collapsed rail, because the acceptance asks
// for both modes.
const EXTRA = {
  '04-scope-band': [
    {
      name: 'home-light-1024-expanded',
      width: 1024,
      height: 768,
      query: 'screen=home',
    },
  ],
}

// Diagnostic-only frames (not shipped): does the shell still fit when the
// sidebar is expanded at 1024, which is the app's default at that width?
const DIAGNOSTIC = [
  { name: 'diag-home-light-1024-expanded', width: 1024, height: 768, query: 'screen=home' },
  { name: 'diag-pet-light-1024-expanded', width: 1024, height: 768, query: 'screen=pet' },
  { name: 'diag-pet-light-1024-rail', width: 1024, height: 768, query: 'screen=pet&sidebar=rail' },
  { name: 'diag-home-light-1280-expanded', width: 1280, height: 800, query: 'screen=home' },
  { name: 'diag-pet-light-1280-expanded', width: 1280, height: 800, query: 'screen=pet' },
]

const report = []
const failures = []

function pngSize(file) {
  const buffer = fs.readFileSync(file)
  if (buffer.toString('ascii', 1, 4) !== 'PNG') {
    throw new Error(`${file} is not a PNG`)
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

const browser = await chromium.launch()

for (const direction of directions) {
  const htmlPath = path.join(navRoot, direction, 'index.html')
  const fileUrl = pathToFileURL(htmlPath).href

  for (const shot of [
    ...SHOTS,
    ...(ACTIVE_SERIES[direction] ?? []),
    ...(EXTRA[direction] ?? []),
    ...DIAGNOSTIC,
  ]) {
    const diagnostic = shot.name.startsWith('diag-')
    const outDir = diagnostic ? path.join(here, 'diagnostics') : path.join(navRoot, direction)
    fs.mkdirSync(outDir, { recursive: true })

    const page = await browser.newPage({
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: 1,
    })
    const externalRequests = []
    const pageErrors = []
    page.on('request', (request) => {
      const url = request.url()
      if (!url.startsWith('file://') && !url.startsWith('data:')) {
        externalRequests.push(url)
      }
    })
    page.on('pageerror', (error) => pageErrors.push(String(error)))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${fileUrl}?${shot.query}`, { waitUntil: 'load' })
    await page.evaluate(async () => {
      if (document.fonts) {
        await document.fonts.ready
      }
    })
    await page.waitForTimeout(120)

    const metrics = await page.evaluate(() => {
      const rect = (selector) => {
        const el = document.querySelector(selector)
        if (!el) return null
        const box = el.getBoundingClientRect()
        return {
          left: Math.round(box.left),
          right: Math.round(box.right),
          width: Math.round(box.width),
          height: Math.round(box.height),
        }
      }
      const topbar = document.querySelector('.topbar')
      const scopeNav = document.querySelector('.scope-nav')
      const scopeLeft = document.querySelector('.scope-left')
      const scopeRight = document.querySelector('.scope-right')
      const navLinks = [...document.querySelectorAll('.scope-nav .nav-item')].map((el) => {
        const style = getComputedStyle(el)
        return {
          label: el.textContent.trim().replace(/\s+/g, ' '),
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          color: style.color,
          width: Math.round(el.getBoundingClientRect().width),
          current: el.getAttribute('aria-current'),
          visible: el.getBoundingClientRect().width > 0,
        }
      })
      const navRect = scopeNav?.getBoundingClientRect()
      const leftRect = scopeLeft?.getBoundingClientRect()
      const rightRect = scopeRight?.getBoundingClientRect()
      return {
        screen: document.body.dataset.screen,
        dense: document.documentElement.className,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        documentScrollWidth: document.documentElement.scrollWidth,
        topbar: rect('.topbar'),
        topbarOverflow: topbar ? topbar.scrollWidth - topbar.clientWidth : null,
        navOverflow: topbar
          ? (() => {
              const nav = topbar.querySelector('nav')
              return nav ? nav.scrollWidth - nav.clientWidth : null
            })()
          : null,
        content: rect('.content'),
        firstHeading: (() => {
          const h1 = document.querySelector('h1')
          return h1 ? { text: h1.textContent.trim(), width: Math.round(h1.getBoundingClientRect().width) } : null
        })(),
        titleBlock: rect('.band-title') ?? rect('.masthead-title') ?? rect('.scope') ?? null,
        scopeBand: rect('.scope-band'),
        scopeLeft: rect('.scope-left'),
        scopeNav: rect('.scope-nav'),
        scopeRight: rect('.scope-right'),
        navZonesOverlap:
          navRect && leftRect && rightRect
            ? Math.max(0, leftRect.right - navRect.left, navRect.right - rightRect.left)
            : null,
        navZonesGap:
          navRect && leftRect && rightRect
            ? {
                left: Math.round(navRect.left - leftRect.right),
                right: Math.round(rightRect.left - navRect.right),
              }
            : null,
        scopeNavScroll: scopeNav
          ? { scrollWidth: scopeNav.scrollWidth, clientWidth: scopeNav.clientWidth }
          : null,
        navLinks,
      }
    })

    // Shipped frames live beside their index.html and are named by state;
    // diagnostics keep the direction prefix because they share one folder.
    const pngPath = path.join(
      outDir,
      diagnostic ? `${direction}-${shot.name}.png` : `${shot.name}.png`,
    )
    await page.screenshot({ path: pngPath, type: 'png' })
    const size = pngSize(pngPath)
    const row = {
      direction,
      shot: shot.name,
      diagnostic,
      path: path.relative(navRoot, pngPath),
      ...size,
      expectedWidth: shot.width,
      ok: size.width === shot.width,
      externalRequests,
      pageErrors,
      metrics,
    }
    report.push(row)
    if (!row.ok) failures.push(`${pngPath}: width ${size.width}, expected ${shot.width}`)
    if (externalRequests.length) failures.push(`${pngPath}: external requests ${externalRequests.join(', ')}`)
    if (pageErrors.length) failures.push(`${pngPath}: page errors ${pageErrors.join(' | ')}`)
    if (metrics.documentScrollWidth > shot.width) {
      failures.push(
        `${pngPath}: document scrollWidth ${metrics.documentScrollWidth} > viewport ${shot.width}`,
      )
    }
    if (metrics.topbarOverflow > 0) {
      failures.push(`${pngPath}: topbar overflow ${metrics.topbarOverflow}px`)
    }
    console.log(
      `${direction}/${shot.name}: ${size.width}x${size.height}` +
        ` topbarOverflow=${metrics.topbarOverflow} navOverflow=${metrics.navOverflow}` +
        ` scrollWidth=${metrics.documentScrollWidth}` +
        ` h1=${metrics.firstHeading?.text ?? 'none'}` +
        (pageErrors.length ? ` ERRORS=${pageErrors.length}` : '') +
        (externalRequests.length ? ` EXTERNAL=${externalRequests.length}` : '') +
        (metrics.scopeBand
          ? ` | band=${metrics.scopeBand.width} left=${metrics.scopeLeft.width}` +
            ` nav=${metrics.scopeNav.width} right=${metrics.scopeRight.width}` +
            ` zonesOverlap=${metrics.navZonesOverlap} gaps=${JSON.stringify(metrics.navZonesGap)}` +
            ` navScroll=${JSON.stringify(metrics.scopeNavScroll)}` +
            ` navItems=${metrics.navLinks.length}`
          : ''),
    )
    await page.close()
  }
}

await browser.close()

fs.writeFileSync(path.join(here, 'render-report.json'), JSON.stringify(report, null, 2) + '\n')
if (failures.length) {
  console.error(`\nFAILURES (${failures.length}):`)
  for (const failure of failures) console.error(' - ' + failure)
  process.exitCode = 1
} else {
  console.log(`\nAll ${report.filter((row) => !row.diagnostic).length} shipped frames passed the width/network/overflow checks.`)
}
