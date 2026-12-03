// Render the V1 page-head mockup from file:// with Playwright (Chromium) and
// measure the rendered DOM. Build-time only; the mockup itself ships as a
// single self-contained HTML file with no network access.
//
//   node _build/render.mjs
//
// Writes screenshots/*.png (exact viewport, deviceScaleFactor 1) and
// measure.json next to index.html. Exits non-zero when any check fails.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const shotsDir = path.join(root, 'screenshots')
const htmlPath = path.join(root, 'index.html')
const fileUrl = pathToFileURL(htmlPath).href
fs.mkdirSync(shotsDir, { recursive: true })

const SHOTS = [
  { page: 'vaccinations', width: 1440, height: 900, theme: 'light', name: 'vaccinations-1440-light' },
  { page: 'vaccinations', width: 1440, height: 900, theme: 'dark', name: 'vaccinations-1440-dark' },
  { page: 'vaccinations', width: 1024, height: 768, theme: 'light', name: 'vaccinations-1024-light' },
  { page: 'appointments', width: 1440, height: 900, theme: 'light', name: 'appointments-1440-light' },
  { page: 'appointments', width: 1440, height: 900, theme: 'dark', name: 'appointments-1440-dark' },
  { page: 'appointments', width: 1024, height: 768, theme: 'light', name: 'appointments-1024-light' },
]

const round = (value) => Math.round(value * 10) / 10

function pngSize(file) {
  const buffer = fs.readFileSync(file)
  if (buffer.toString('ascii', 1, 4) !== 'PNG') {
    throw new Error(`${file} is not a PNG`)
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

const METRICS = () => {
  const round = (value) => Math.round(value * 10) / 10
  const bySelector = (selector) => document.querySelector(selector)
  const rect = (element) => {
    if (!element) return null
    const box = element.getBoundingClientRect()
    return {
      left: round(box.left),
      top: round(box.top),
      right: round(box.right),
      bottom: round(box.bottom),
      width: round(box.width),
      height: round(box.height),
    }
  }
  const style = (element) => (element ? getComputedStyle(element) : null)
  const textRect = (element) => {
    if (!element) return null
    const range = document.createRange()
    range.selectNodeContents(element)
    const box = range.getBoundingClientRect()
    return { left: round(box.left), top: round(box.top), right: round(box.right), bottom: round(box.bottom), width: round(box.width) }
  }
  const visible = (element) => element !== null && element.getBoundingClientRect().width > 0 && getComputedStyle(element).display !== 'none'

  const pageName = document.documentElement.dataset.page
  const page = document.querySelector(`[data-page-panel="${pageName}"]`)
  const band = bySelector('.band')
  const sidebar = bySelector('.sidebar')
  const content = bySelector('.content')
  const head = page.querySelector('.page-head')
  const title = page.querySelector('.page-title')
  const meta = page.querySelector('.page-meta')
  const action = page.querySelector('.page-actions .btn')
  const secondary = page.querySelector('.page-secondary')
  const tableCard = page.querySelector('.table-card')
  const table = page.querySelector('table')
  const headerRow = table.querySelector('thead tr')
  const firstRow = table.querySelector('tbody tr')
  const rows = [...table.querySelectorAll('tbody tr')]
  const navCurrent = document.querySelector('.nav-item[aria-current="page"]')
  const overline = bySelector('.band-overline')
  const nav = bySelector('.band-nav')
  const bandActions = bySelector('.band-actions')
  const search = bySelector('.search-btn')

  const actionBox = rect(action)
  const headBox = rect(head)
  const titleBox = rect(title)
  const metaBox = rect(meta)
  const secondaryBox = rect(secondary)
  const tableBox = rect(tableCard)

  const titleStyle = style(title)
  const metaStyle = style(meta)
  const bandStyle = style(band)
  const contentStyle = style(content)
  const cardStyle = style(tableCard)

  return {
    page: pageName,
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
    viewport: { width: window.innerWidth, height: window.innerHeight },
    documentScrollWidth: document.documentElement.scrollWidth,
    documentScrollHeight: document.documentElement.scrollHeight,
    sidebar: { ...rect(sidebar), borderRight: style(sidebar).borderRightWidth },
    band: {
      ...rect(band),
      height: round(band.getBoundingClientRect().height),
      borderBottomWidth: bandStyle.borderBottomWidth,
      borderBottomColor: bandStyle.borderBottomColor,
      background: bandStyle.backgroundColor,
      paddingLeft: bandStyle.paddingLeft,
      paddingRight: bandStyle.paddingRight,
    },
    bandContent: {
      toggle: rect(bySelector('.band-toggle')),
      rule: rect(bySelector('.band-rule')),
      overline: { ...rect(overline), text: overline.textContent.replace(/\s+/g, ' ').trim(), fontSize: style(overline).fontSize, letterSpacing: style(overline).letterSpacing, displayed: visible(overline) },
      nav: rect(nav),
      current: navCurrent
        ? {
            ...rect(navCurrent),
            label: (() => {
              const clone = navCurrent.cloneNode(true)
              clone.querySelectorAll('.nav-dot, .nav-badge').forEach((node) => node.remove())
              return clone.textContent.trim()
            })(),
            fontSize: style(navCurrent).fontSize,
            fontWeight: style(navCurrent).fontWeight,
            color: style(navCurrent).color,
            dot: rect(navCurrent.querySelector('.nav-dot')),
            badge: rect(navCurrent.querySelector('.nav-badge')),
          }
        : null,
      actions: {
        box: rect(bandActions),
        search: { ...rect(search), labelDisplay: style(bySelector('.search-label')).display },
        theme: rect(bySelector('.icon-btn')),
        owner: rect(bySelector('.owner')),
      },
    },
    content: {
      ...rect(content),
      paddingTop: contentStyle.paddingTop,
      paddingLeft: contentStyle.paddingLeft,
      paddingRight: contentStyle.paddingRight,
      scrollHeight: content.scrollHeight,
      clientHeight: content.clientHeight,
    },
    head: {
      box: headBox,
      title: {
        ...titleBox,
        text: title.textContent.trim(),
        textWidth: textRect(title)?.width ?? null,
        fontSize: titleStyle.fontSize,
        lineHeight: titleStyle.lineHeight,
        fontWeight: titleStyle.fontWeight,
        letterSpacing: titleStyle.letterSpacing,
        color: titleStyle.color,
      },
      meta: {
        ...metaBox,
        text: meta.textContent.replace(/\s+/g, ' ').trim(),
        textWidth: textRect(meta)?.width ?? null,
        fontSize: metaStyle.fontSize,
        lineHeight: metaStyle.lineHeight,
        color: metaStyle.color,
        overdueColor: style(page.querySelector('.meta-overdue'))?.color ?? null,
      },
      blockHeight: round(headBox.height),
    },
    action: {
      ...actionBox,
      centerY: round((actionBox.top + actionBox.bottom) / 2),
      text: action.textContent.replace(/\s+/g, ' ').trim(),
      fontSize: style(action).fontSize,
      fontWeight: style(action).fontWeight,
      backgroundColor: style(action).backgroundColor,
      color: style(action).color,
      borderRadius: style(action).borderRadius,
      icon: rect(action.querySelector('svg')),
    },
    headCenter: {
      headCenterY: round((headBox.top + headBox.bottom) / 2),
      deltaActionVsHead: round((actionBox.top + actionBox.bottom) / 2 - (headBox.top + headBox.bottom) / 2),
    },
    secondaryRow: {
      ...secondaryBox,
      controls: pageName === 'vaccinations'
        ? [...page.querySelectorAll('.select')].map((select) => ({ ...rect(select), value: select.value, fontSize: style(select).fontSize, height: style(select).height }))
        : [...page.querySelectorAll('.seg button')].map((button) => ({
            ...rect(button),
            label: button.textContent.trim(),
            pressed: button.getAttribute('aria-pressed'),
            background: style(button).backgroundColor,
            fontSize: style(button).fontSize,
            fontWeight: style(button).fontWeight,
          })),
      groups: [...page.querySelectorAll('.seg')].map((group) => rect(group)),
    },
    table: {
      card: { ...tableBox, borderRadius: cardStyle.borderRadius, backgroundColor: cardStyle.backgroundColor, borderColor: cardStyle.borderTopColor },
      headerRow: { ...rect(headerRow), height: round(headerRow.getBoundingClientRect().height) },
      firstRow: { ...rect(firstRow), height: round(firstRow.getBoundingClientRect().height) },
      rowCount: rows.length,
      lastRowBottom: rows.length ? round(rows[rows.length - 1].getBoundingClientRect().bottom) : null,
      headerLabels: [...table.querySelectorAll('thead th')].map((th) => th.textContent.replace(/\s+/g, ' ').trim()),
      firstRowText: rows.length
        ? [...rows[0].querySelectorAll('td')].map((td) => td.textContent.replace(/\s+/g, ' ').trim())
        : [],
    },
    alignments: {
      leftEdges: {
        title: titleBox.left,
        meta: metaBox.left,
        secondaryRow: secondaryBox.left,
        table: tableBox.left,
      },
      rightEdges: {
        action: actionBox.right,
        table: tableBox.right,
      },
      bandBottomY: round(band.getBoundingClientRect().bottom),
      firstContentRowY: headBox.top,
      secondaryRowY: secondaryBox.top,
      tableTopY: tableBox.top,
    },
  }
}

const browser = await chromium.launch()
const report = {
  variant: 'v1-page-head',
  title: 'V1 page head — Appointments / Vaccinations (pet scope, Bella)',
  source: { html: 'index.html', url: fileUrl, renderedFrom: 'file://' },
  renderedAt: new Date().toISOString(),
  deviceScaleFactor: 1,
  pages: { vaccinations: {}, appointments: {} },
  screenshots: [],
  checks: [],
}

const checks = []
function check(id, ok, detail) {
  checks.push({ id, status: ok ? 'passed' : 'failed', detail })
}

for (const shot of SHOTS) {
  const viewport = { width: shot.width, height: shot.height }
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  const externalRequests = []
  const pageErrors = []
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith('file://') && !url.startsWith('data:')) externalRequests.push(url)
  })
  page.on('pageerror', (error) => pageErrors.push(String(error)))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const url = `${fileUrl}?page=${shot.page}&theme=${shot.theme}`
  await page.goto(url, { waitUntil: 'load' })
  await page.evaluate(async () => {
    if (document.fonts) await document.fonts.ready
  })
  await page.waitForTimeout(150)

  const metrics = await page.evaluate(METRICS)
  const outPath = path.join(shotsDir, `${shot.name}.png`)
  await page.screenshot({ path: outPath, type: 'png', animations: 'disabled' })
  const size = pngSize(outPath)

  report.screenshots.push({
    name: `${shot.name}.png`,
    path: path.relative(root, outPath),
    ...size,
    expected: viewport,
    ok: size.width === shot.width && size.height === shot.height,
    externalRequests,
    pageErrors,
  })
  report.pages[shot.page][`${shot.width}-${shot.theme}`] = metrics

  check(`${shot.name}: png is exactly ${shot.width}x${shot.height}`, size.width === shot.width && size.height === shot.height, `${size.width}x${size.height}`)
  check(`${shot.name}: no external request`, externalRequests.length === 0, externalRequests.join(', ') || 'none')
  check(`${shot.name}: no page error`, pageErrors.length === 0, pageErrors.join(' | ') || 'none')
  check(`${shot.name}: no horizontal overflow`, metrics.documentScrollWidth <= shot.width, `scrollWidth ${metrics.documentScrollWidth} <= ${shot.width}`)
  check(`${shot.name}: page fits without scrolling`, metrics.content.scrollHeight <= metrics.content.clientHeight + 1, `scrollHeight ${metrics.content.scrollHeight} vs clientHeight ${metrics.content.clientHeight}`)
  check(`${shot.name}: band is 76 px`, Math.abs(metrics.band.height - 76) < 0.5, `${metrics.band.height} px`)
  check(`${shot.name}: band bottom y = 76`, Math.abs(metrics.alignments.bandBottomY - 76) < 0.5, `${metrics.alignments.bandBottomY}`)
  check(`${shot.name}: content top y = 100`, Math.abs(metrics.alignments.firstContentRowY - 100) < 0.5, `${metrics.alignments.firstContentRowY}`)

  const left = metrics.alignments.leftEdges
  const leftSpread = Math.max(...Object.values(left)) - Math.min(...Object.values(left))
  check(`${shot.name}: title/meta/secondary/table share one left edge`, leftSpread < 0.5, JSON.stringify(left))
  const right = metrics.alignments.rightEdges
  check(`${shot.name}: action right edge = table right edge`, Math.abs(right.action - right.table) < 0.5, JSON.stringify(right))
  check(`${shot.name}: action is centred against the title block`, Math.abs(metrics.headCenter.deltaActionVsHead) <= 0.6, `delta ${metrics.headCenter.deltaActionVsHead} px`)
  check(`${shot.name}: table sits below the secondary row`, metrics.alignments.tableTopY - metrics.secondaryRow.bottom > 20, `gap ${round(metrics.alignments.tableTopY - metrics.secondaryRow.bottom)} px`)

  const expectedLeft = shot.width === 1440 ? 304 : 272
  const expectedRight = shot.width - 24
  check(`${shot.name}: frame gutter is 24 px`, Math.abs(left.table - expectedLeft) < 0.5 && Math.abs(right.table - expectedRight) < 0.5, `left ${left.table}, right ${right.table}`)

  console.log(
    `${shot.name}: ${size.width}x${size.height} band=${metrics.band.height}` +
      ` head@${metrics.alignments.firstContentRowY} secondary@${metrics.alignments.secondaryRowY}` +
      ` table@${metrics.alignments.tableTopY} left=${left.table} right=${right.table}` +
      ` action=${metrics.action.width}x${metrics.action.height} centreDelta=${metrics.headCenter.deltaActionVsHead}`,
  )
  await page.close()
}

await browser.close()

// Token sanity: the mockup must paint the release palette, not invented values.
const light = report.pages.vaccinations['1440-light']
const dark = report.pages.vaccinations['1440-dark']
check('light: paper background', light.band.background === 'rgb(250, 248, 245)', light.band.background)
check('light: card surface', light.table.card.backgroundColor === 'rgb(255, 255, 255)', light.table.card.backgroundColor)
check('light: title ink', light.head.title.color === 'rgb(27, 26, 24)', light.head.title.color)
check('dark: paper background', dark.band.background === 'rgb(20, 23, 26)', dark.band.background)
check('dark: card surface', dark.table.card.backgroundColor === 'rgb(29, 34, 39)', dark.table.card.backgroundColor)
check('dark: title ink', dark.head.title.color === 'rgb(244, 241, 236)', dark.head.title.color)
check('dark: primary action text flips', dark.action.backgroundColor === 'rgb(87, 199, 182)' && dark.action.color === 'rgb(13, 17, 19)', `${dark.action.backgroundColor} / ${dark.action.color}`)

report.checks = checks
const failed = checks.filter((item) => item.status === 'failed')
report.summary = {
  shots: report.screenshots.length,
  checks: checks.length,
  passed: checks.length - failed.length,
  failed: failed.length,
}

fs.writeFileSync(path.join(root, 'measure.json'), JSON.stringify(report, null, 2) + '\n')

if (failed.length > 0) {
  console.error(`\nFAILED (${failed.length}):`)
  for (const item of failed) console.error(` - ${item.id}: ${item.detail}`)
  process.exitCode = 1
} else {
  console.log(`\nAll ${checks.length} checks passed; ${report.screenshots.length} frames written.`)
}
