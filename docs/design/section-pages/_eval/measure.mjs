// Independent measurement pass for the section-page mockups.
//
// Reads the frames produced by render.mjs? No — measures the same file:// pages
// live in Chromium, so the numbers are independent of the designers' JSON.
// One record per variant × page × frame × theme.
//
// Definitions (identical across variants so the table is comparable):
//   band bottom y      bottom of the frozen 76 px header band
//   first content y    top of the first page-level block below the band
//   secondary row y    top of a *separate* page row below the first block;
//                      null when the variant merged its controls into the first
//                      block (V2/V3) — the controls rect is always recorded
//   table top y        top of the table card border box (the app's 230/212 px
//                      baseline quantity), plus table element / thead / first row
//   action rect        border box of the primary button
//   left edges         content column, title, meta line, first control, table card
//
// Run: PLAYWRIGHT_BROWSERS_PATH=0 node docs/design/section-pages/_eval/measure.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const sectionRoot = path.resolve(here, '..')
const outPath = path.join(here, 'measure-eval.json')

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

// Kept in sync with render.mjs; defined here so this file is self-contained.
const ADAPTER = {
  v1: {
    section: '[data-page-panel]',
    band: '[data-testid="band"]',
    content: 'main.content',
    first: '[data-testid="page-head"]',
    secondary: '[data-testid="page-secondary"]',
    controls: '[data-testid="page-secondary"]',
    title: 'h1.page-title',
    meta: '.page-meta',
    action: '[data-testid="vaccination-add"], [data-testid="appointment-book"]',
    card: '.table-card',
    count: '.page-meta',
    table: 'table',
  },
  v2: {
    section: 'section.page',
    band: '[data-testid="app-header"]',
    content: '[data-testid="app-scroll"]',
    first: '[data-role="toolbar"]',
    secondary: null,
    controls: '[data-role="controls"]',
    title: '[data-role="title"]',
    meta: null,
    action: '[data-role="action"] .btn, [data-role="action"] button',
    card: '[data-role="table"]',
    count: '[data-role="count"]',
    table: 'table',
  },
  v3: {
    section: 'section[data-page]',
    band: '[data-measure="band"]',
    content: '[data-measure="content"]',
    first: '[data-measure="control-row"]',
    secondary: null,
    controls: '[data-measure="controls"]',
    title: null,
    meta: null,
    action: '[data-measure="action"]',
    card: '[data-measure="table-card"]',
    count: '[data-measure="count-chip"]',
    table: 'table',
  },
}

const MEASURE = (adapter) => {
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
  const style = (el, props) => {
    if (!el) return null
    const cs = getComputedStyle(el)
    return Object.fromEntries(props.map((prop) => [prop, cs.getPropertyValue(prop)]))
  }
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null)
  const isVisible = (el) => {
    if (!el) return false
    const box = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return box.width > 0 && box.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'
  }
  const visible = (elements) => elements.filter(isVisible)

  const section = visible([...document.querySelectorAll(adapter.section)])[0] ?? null
  const scope = section ?? document
  const pick = (selector) => (selector ? scope.querySelector(selector) : null)
  const pickAll = (selector) => (selector ? [...scope.querySelectorAll(selector)] : [])

  const band = document.querySelector(adapter.band)
  const content = adapter.content.startsWith('main')
    ? document.querySelector(adapter.content)
    : document.querySelector(adapter.content)
  const first = pick(adapter.first)
  const secondary = pick(adapter.secondary)
  const controls = pick(adapter.controls)
  const title = pick(adapter.title)
  const meta = pick(adapter.meta)
  const action = pick(adapter.action)
  const card = pick(adapter.card)
  const table = pick(adapter.table)
  const count = pick(adapter.count)
  const firstControl = controls ? controls.querySelector('select, .segment, button, .select') : null

  const headRow = table?.querySelector('thead tr') ?? null
  const firstRow = table?.querySelector('tbody tr') ?? null
  const rows = table ? table.querySelectorAll('tbody tr') : []

  // Anything visible poking past the viewport is an overflow source.
  const offenders = []
  for (const el of document.querySelectorAll('body *')) {
    if (!isVisible(el)) continue
    const box = el.getBoundingClientRect()
    if (box.right > window.innerWidth + 0.5) {
      offenders.push({
        tag: el.tagName.toLowerCase(),
        testid: el.getAttribute('data-testid') ?? el.getAttribute('data-measure') ?? null,
        cls: typeof el.className === 'string' ? el.className.split(/\s+/).slice(0, 3).join('.') : null,
        right: round(box.right),
        width: round(box.width),
      })
      if (offenders.length >= 8) break
    }
  }

  const intersect = (a, b) => {
    if (!a || !b) return 0
    return round(
      Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
        Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)),
    )
  }

  const contentRect = rect(content)
  const contentStyle = content ? getComputedStyle(content) : null
  const bandText = band ? text(band) : null
  const titleText = isVisible(title) ? text(title) : null
  const metaText = isVisible(meta) ? text(meta) : null
  const countText = isVisible(count) ? text(count) : null
  const actionRect = rect(action)
  const cardRect = rect(card)
  const titleRect = isVisible(title) ? rect(title) : null
  const metaRect = isVisible(meta) ? rect(meta) : null
  const controlsRect = rect(controls)
  const fControlRect = rect(firstControl)
  const countRect = isVisible(count) ? rect(count) : null

  const bandBottom = band ? round(band.getBoundingClientRect().bottom) : null
  const firstTop = first ? round(first.getBoundingClientRect().top) : null
  const secondaryTop = secondary ? round(secondary.getBoundingClientRect().top) : null
  const tableTop = cardRect ? cardRect.top : null

  const titlesInContent = visible([
    ...scope.querySelectorAll('h1, h2, h3, [role="heading"]'),
  ]).map((el) => ({ level: el.tagName.toLowerCase(), text: text(el), rect: rect(el) }))

  const bandNavCurrent = [...document.querySelectorAll('.nav-item[aria-current="page"], [data-nav][aria-current="page"]')]
    .filter(isVisible)
    .map((el) => text(el))

  return {
    page: section?.getAttribute('data-page-panel') ?? section?.getAttribute('data-screen') ?? section?.getAttribute('data-page') ?? null,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    band: {
      rect: rect(band),
      bottom: bandBottom,
      text: bandText,
      navCurrent: bandNavCurrent,
      style: style(band, ['height', 'background-color', 'border-bottom-color']),
    },
    content: {
      rect: contentRect,
      style: contentStyle ? style(content, ['padding-top', 'padding-left', 'padding-right', 'overflow-x']) : null,
    },
    firstBlock: { name: adapter.first, rect: rect(first), top: firstTop },
    secondaryRow: {
      present: Boolean(secondary),
      rect: rect(secondary),
      top: secondaryTop,
      note: secondary ? null : 'merged into the first block (controls sit on the head/toolbar row)',
    },
    controls: {
      rect: controlsRect,
      firstControl: fControlRect,
      firstControlTag: firstControl?.tagName.toLowerCase() ?? null,
      firstControlText: text(firstControl),
    },
    action: {
      rect: actionRect,
      label: text(action),
      visible: isVisible(action),
      style: style(action, ['height', 'padding-left', 'padding-right', 'border-radius', 'font-size', 'font-weight', 'background-color', 'color']),
    },
    title: {
      present: Boolean(titleRect),
      rect: titleRect,
      text: titleText,
      style: titleRect ? style(title, ['font-size', 'line-height', 'font-weight', 'letter-spacing', 'color']) : null,
      inBand: titleText && bandText ? bandText.includes(titleText) : null,
    },
    meta: { present: Boolean(metaRect), rect: metaRect, text: metaText },
    table: {
      card: cardRect,
      top: tableTop,
      table: rect(table),
      headRow: rect(headRow),
      firstRow: rect(firstRow),
      rowCount: rows.length,
      scroll: table ? { scrollWidth: round(table.scrollWidth), clientWidth: round(table.clientWidth) } : null,
      cardScroll: card ? { scrollWidth: round(card.scrollWidth), clientWidth: round(card.clientWidth) } : null,
    },
    count: {
      rect: countRect,
      text: countText,
      inMeta: Boolean(meta && count === meta),
      inTableHeader: Boolean(card && count && card.contains(count)),
      betweenControlsAndAction: Boolean(countRect && controlsRect && actionRect && countRect.left >= controlsRect.right && countRect.right <= actionRect.left),
    },
    headings: titlesInContent,
    bandNavCurrent,
    leftEdges: {
      contentColumn: contentRect ? round(contentRect.left + parseFloat(contentStyle?.paddingLeft ?? '0')) : null,
      title: titleRect?.left ?? null,
      meta: metaRect?.left ?? null,
      controls: fControlRect?.left ?? controlsRect?.left ?? null,
      table: cardRect?.left ?? null,
    },
    rightEdges: {
      action: actionRect?.right ?? null,
      table: cardRect?.right ?? null,
      actionMinusTable: actionRect && cardRect ? round(actionRect.right - cardRect.right) : null,
    },
    vertical: {
      bandBottom,
      firstContentTop: firstTop,
      gapBandToContent: bandBottom != null && firstTop != null ? round(firstTop - bandBottom) : null,
      secondaryTop,
      tableTop,
      firstRowTop: firstRow ? round(firstRow.getBoundingClientRect().top) : null,
      actionTop: actionRect?.top ?? null,
      actionBottom: actionRect?.bottom ?? null,
    },
    overlaps: {
      actionTitle: intersect(actionRect, titleRect),
      actionControls: intersect(actionRect, controlsRect),
      actionCount: intersect(actionRect, countRect),
      titleControls: intersect(titleRect, controlsRect),
      controlsCount: intersect(controlsRect, countRect),
    },
    checks: {
      actionVisible: isVisible(action),
      actionHeight: actionRect?.height ?? null,
      actionWidth: actionRect?.width ?? null,
      documentOverflow: document.documentElement.scrollWidth - window.innerWidth,
      contentOverflow: content ? content.scrollWidth - content.clientWidth : null,
      tableOverflow: table ? table.scrollWidth - table.clientWidth : null,
      cardOverflow: card ? card.scrollWidth - card.clientWidth : null,
      offenders,
      visibleHeadingCount: titlesInContent.length,
      bandNavCurrentCount: bandNavCurrent.length,
      viewportExact: window.innerWidth === innerWidth && window.innerHeight === innerHeight,
    },
  }
}

const browser = await chromium.launch()
const report = {
  generatedAt: new Date().toISOString(),
  browser: `Playwright 1.65.1 · Chromium ${browser.version()}`,
  definitions: {
    band_bottom_y: 'bottom edge of the 76 px band (border box)',
    first_content_y: 'top edge of the first page block below the band (head / toolbar / control row)',
    secondary_row_y: 'top edge of a separate secondary row; null when controls were merged into the first block',
    table_top_y: 'top edge of the table card border box — the same quantity as the app baselines 230 / 212',
    whitespace: 'first_content_y − band_bottom_y',
    action_rect: 'border box of the primary action button',
    left_edges: 'content column, title, meta line, first control, table card',
    count_position: 'rect + whether it is in the meta line, between controls and action, or in the table card header',
  },
  variants: {},
  failures: [],
}

for (const variant of VARIANTS) {
  const htmlPath = path.join(sectionRoot, variant.dir, 'index.html')
  const fileUrl = pathToFileURL(htmlPath).href
  const adapter = ADAPTER[variant.id]
  report.variants[variant.id] = { label: variant.label, states: {} }

  for (const pageId of PAGES) {
    for (const frame of FRAMES) {
      for (const theme of THEMES) {
        const stateId = `${pageId}-${frame.width}x${frame.height}-${theme}`
        const context = await browser.newContext({ viewport: { width: frame.width, height: frame.height }, deviceScaleFactor: 1 })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(String(e)))
        const query = `?${variant.pageParam}=${pageId}${theme === 'dark' ? '&theme=dark' : ''}`
        await page.goto(fileUrl + query, { waitUntil: 'load' })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.evaluate(() => document.fonts.ready)
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        const metrics = await page.evaluate(MEASURE, adapter)
        metrics.state = stateId
        metrics.variant = variant.id
        metrics.theme = theme
        metrics.errors = errors
        report.variants[variant.id].states[stateId] = metrics
        await context.close()
        process.stdout.write(`measured ${variant.id} ${stateId}  tableTop=${metrics.table.top}  firstRow=${metrics.table.firstRow?.top}\n`)
      }
    }
  }
}

await browser.close()
fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n')
console.log(`\nwrote ${path.relative(sectionRoot, outPath)}`)
