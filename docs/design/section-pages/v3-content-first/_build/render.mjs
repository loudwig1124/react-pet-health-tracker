// V3 · content-first — build-time render + measurement.
//
// Renders the single self-contained mockup from file:// with Playwright
// (Chromium; on this machine the system Chrome channel, because the bundled
// browser binary is not installed), at the exact viewports and deviceScaleFactor
// 1, and writes:
//   ../screenshots/<screen>-<width>-<theme>.png   (6 deliverables)
//   ../measure.json                              (all claims, per state)
//   ./render-report.json                         (per-frame checks + hashes)
//
// No app source is imported or modified; this file is build-time only.
import { chromium } from '@playwright/test'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const htmlPath = path.join(root, 'index.html')
const shotsDir = path.join(root, 'screenshots')
const fileUrl = pathToFileURL(htmlPath).href

fs.mkdirSync(shotsDir, { recursive: true })

const STATES = [
  { screen: 'vaccinations', theme: 'light', width: 1440, height: 900 },
  { screen: 'vaccinations', theme: 'dark', width: 1440, height: 900 },
  { screen: 'vaccinations', theme: 'light', width: 1024, height: 768 },
  { screen: 'appointments', theme: 'light', width: 1440, height: 900 },
  { screen: 'appointments', theme: 'dark', width: 1440, height: 900 },
  { screen: 'appointments', theme: 'light', width: 1024, height: 768 },
]

// "Today" baselines, measured from the CURRENT production build (the app booted
// from dist/, demo household seeded, same 2026-12-03 clock as the t24 frames)
// and cross-checked against docs/build/shots/t24-pet-section-1440-light.png.
// The t24 PNG and the live build disagree only on the sidebar status size: the
// PNG is an older render (16 px status) and the current tokens render 12/16 500
// muted, which is what this mockup follows.
const TODAY = {
  vaccinations: {
    1440: {
      tableTop: 230,
      firstRow: 271,
      head: 40,
      row: 45,
      action: { left: 1266.6, top: 100, width: 149.4, height: 32 },
      count: { left: 1254, top: 188, width: 162, height: 18 },
    },
    1024: {
      tableTop: 230,
      firstRow: 271,
      head: 40,
      row: 45,
      action: { left: 850.6, top: 100, width: 149.4, height: 32 },
      count: { left: 838, top: 188, width: 162, height: 18 },
    },
    source:
      'live production build (dist) measured with the demo household at the same clock as the t24 frame: table card top 230, thead 40, first tbody row 271 (45 px pitch), toolbar 100–132, filter row 156–206, count line 188–206. The t24 PNG confirms the same card top/border and row hairlines; its pre-fix sidebar status renders 16 px instead of the current 12/16.',
  },
  appointments: {
    1440: {
      tableTop: 212,
      firstRow: 253,
      head: 40,
      row: 44.5,
      action: { left: 1307.7, top: 100, width: 108.3, height: 32 },
      count: { left: 1379.7, top: 170, width: 36.3, height: 18 },
    },
    1024: {
      tableTop: 212,
      firstRow: 253,
      head: 40,
      row: 44.5,
      action: { left: 891.7, top: 100, width: 108.3, height: 32 },
      count: { left: 963.7, top: 170, width: 36.3, height: 18 },
    },
    source:
      'live production build (dist), demo household: table card top 212, thead 40, first row 253, toolbar 100–132, segmented row 156–188, count 170–188. No current-frame Appointments PNG exists; the live layout is the source.',
  },
}

// The frozen band, measured on the live build for the same two states. V3 must
// reproduce it 1:1 (it is not part of the redesign).
const BAND_REFERENCE = {
  'vaccinations-1440': {
    overline: { left: 363, right: 507.7 },
    nav: [
      { label: 'Overview', left: 519.7, width: 73.8 },
      { label: 'Appointments', left: 595.5, width: 108.9 },
      { label: 'Vaccinations 5', left: 706.4, width: 159.3 },
      { label: 'Health Records', left: 867.7, width: 110.8 },
      { label: 'Journal', left: 980.5, width: 62.2 },
    ],
    actions: { left: 1243.9, right: 1416 },
  },
  'appointments-1440': {
    overline: { left: 363, right: 507.7 },
    nav: [
      { label: 'Overview', left: 519.7, width: 73.8 },
      { label: 'Appointments', left: 595.5, width: 154 },
      { label: 'Vaccinations 5', left: 751.4, width: 116.9 },
      { label: 'Health Records', left: 870.3, width: 110.8 },
      { label: 'Journal', left: 983.2, width: 62.2 },
    ],
    actions: { left: 1243.9, right: 1416 },
  },
  'vaccinations-1024': {
    overline: { left: 315, right: 395.3 },
    nav: [
      { label: 'Overview', left: 399.3, width: 61.9 },
      { label: 'Appointments', left: 461.2, width: 93.1 },
      { label: 'Vaccinations 5', left: 554.3, width: 147.8 },
      { label: 'Health Records', left: 702.1, width: 96.5 },
      { label: 'Journal', left: 798.6, width: 51.1 },
    ],
    actions: { left: 878, right: 1000 },
  },
  'appointments-1024': {
    overline: { left: 315, right: 395.3 },
    nav: [
      { label: 'Overview', left: 399.3, width: 61.9 },
      { label: 'Appointments', left: 461.2, width: 141.8 },
      { label: 'Vaccinations 5', left: 603, width: 101.7 },
      { label: 'Health Records', left: 704.7, width: 96.5 },
      { label: 'Journal', left: 801.2, width: 51.1 },
    ],
    actions: { left: 878, right: 1000 },
  },
}

const round = (value) => Math.round(value * 10) / 10

function pngSize(buffer) {
  if (buffer.toString('ascii', 1, 4) !== 'PNG') {
    throw new Error('not a PNG')
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

const browser = await chromium.launch({ channel: 'chrome' })
const report = []
const measure = {
  variant: 'v3-content-first',
  title:
    'V3 · content-first — controls + action on one row; count on the table card header; table 56 px higher',
  generated: new Date().toISOString(),
  browser: 'Playwright 1.65.1 · Chromium channel "chrome" (Chrome 158.0.8127.107)',
  deviceScaleFactor: 1,
  page: 'file://' + htmlPath,
  definitions: {
    band_bottom_y: 'bottom edge of the 76 px band (header border-box bottom; the 1 px border sits at y 75)',
    first_content_y: 'top edge of the page control row = content padding top 24 below the band',
    table_top_y: 'top edge of the table card border box (the same quantity as the 230 px / 212 px baselines)',
    table_head_y: 'top edge of the thead row inside the card border (40 px tall)',
    first_row_y: 'top edge of the first tbody row; the app’s row pitch is 45 px (44 px content + hairline)',
    action_rect: 'border box of the primary action button (unchanged 32 px height and 14/500 label)',
    left_edge_x: 'x of the content gutter / first control / table card (304 at 1440, 272 at 1024)',
    count_chip_rect:
      'border box of the quiet count chip, absolutely placed in the table card header row (centred on the 40 px head)',
    delta_vs_today: 'new value minus today; negative = higher on the page',
  },
  today: TODAY,
  band_reference_source:
    'live production build measured with the same demo household (see _build/real-app.json); the band is frozen and is compared, not redesigned',
  states: [],
}

function usableText(rootEl) {
  // Visible text only: skip .sr-only and any display:none subtree.
  let out = ''
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT)
  let node
  while ((node = walker.nextNode())) {
    const parent = node.parentElement
    if (parent === null) continue
    if (parent.closest('.sr-only')) continue
    let hidden = false
    for (let n = parent; n !== null; n = n.parentElement) {
      if (getComputedStyle(n).display === 'none') {
        hidden = true
        break
      }
    }
    if (!hidden) out += node.textContent
  }
  return out.replace(/\s+/g, ' ').trim()
}

for (const state of STATES) {
  const query = `?screen=${state.screen}&theme=${state.theme}`
  const page = await browser.newPage({
    viewport: { width: state.width, height: state.height },
    deviceScaleFactor: 1,
  })
  const externalRequests = []
  const pageErrors = []
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith('file://') && !url.startsWith('data:')) externalRequests.push(url)
  })
  page.on('pageerror', (error) => pageErrors.push(String(error)))
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(`console: ${message.text()}`)
  })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${fileUrl}${query}`, { waitUntil: 'load' })
  await page.evaluate(async () => {
    if (document.fonts) await document.fonts.ready
  })
  await page.waitForTimeout(150)

  const metrics = await page.evaluate(() => {
    const pageEl = document.querySelector('section[data-page]:not([hidden])')
    const q = (sel) => (pageEl ? pageEl.querySelector(sel) : null)
    const rect = (el) => {
      if (!el) return null
      const b = el.getBoundingClientRect()
      return {
        left: Math.round(b.left * 10) / 10,
        top: Math.round(b.top * 10) / 10,
        right: Math.round(b.right * 10) / 10,
        bottom: Math.round(b.bottom * 10) / 10,
        width: Math.round(b.width * 10) / 10,
        height: Math.round(b.height * 10) / 10,
      }
    }
    const style = (el, props) => {
      if (!el) return null
      const computed = getComputedStyle(el)
      const out = {}
      for (const prop of props) out[prop] = computed.getPropertyValue(prop)
      return out
    }
    const visibleText = (rootEl) => {
      let out = ''
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT)
      let node
      while ((node = walker.nextNode())) {
        const parent = node.parentElement
        if (parent === null) continue
        if (parent.closest('.sr-only')) continue
        let hidden = false
        for (let n = parent; n !== null; n = n.parentElement) {
          if (getComputedStyle(n).display === 'none') {
            hidden = true
            break
          }
        }
        if (!hidden) out += node.textContent
      }
      return out.replace(/\s+/g, ' ').trim()
    }

    const band = document.querySelector('[data-measure="band"]')
    const content = document.querySelector('[data-measure="content"]')
    const controlRow = q('[data-measure="control-row"]')
    const controls = q('[data-measure="controls"]')
    const firstControl = q('[data-measure="first-control"]')
    const action = q('[data-measure="action"]')
    const card = q('[data-measure="table-card"]')
    const head = q('[data-measure="table-head"]')
    const rows = [...(pageEl ? pageEl.querySelectorAll('[data-measure="table-body"] tr') : [])]
    const firstRow = rows[0] ?? null
    const secondRow = rows[1] ?? null
    const chip = q('[data-measure="count-chip"]')
    const select = q('.select')
    const segment = q('.segment[aria-pressed="true"]')
    const nav = document.querySelector('.band-nav')
    const navItems = [...document.querySelectorAll('.band-nav .nav-item')]
    const bandActions = document.querySelector('.band-actions')
    const sidebar = document.querySelector('.sidebar')
    const scroll = document.querySelector('.scroll')
    const tableScroll = q('.table-scroll')
    const ths = [...(pageEl ? pageEl.querySelectorAll('thead th') : [])]
    const visible = document.querySelectorAll('section[data-page]:not([hidden])').length

    let headerGap = null
    if (chip && head) {
      const chipLeft = chip.getBoundingClientRect().left
      const rights = []
      head.querySelectorAll('th').forEach((th) => {
        if (th.querySelector('.sr-only') && th.textContent.trim() === 'Actions') return
        const walker = document.createTreeWalker(th, NodeFilter.SHOW_TEXT)
        let node
        while ((node = walker.nextNode())) {
          if (node.textContent.trim() === '') continue
          const range = document.createRange()
          range.selectNodeContents(node)
          const box = range.getBoundingClientRect()
          if (box.width > 0) rights.push(box.right)
        }
      })
      if (rights.length > 0) headerGap = Math.round((chipLeft - Math.max(...rights)) * 10) / 10
    }

    return {
      screen: pageEl ? pageEl.getAttribute('data-page') : null,
      visibleScreens: visible,
      sidebar: {
        rect: rect(sidebar),
        width: sidebar ? sidebar.getBoundingClientRect().width : null,
        pet_row: rect(document.querySelector('.pet-row[aria-current="page"]')),
        status: (() => {
          const status = document.querySelector('.pet-row[aria-current="page"] .pet-status')
          return status
            ? {
                rect: rect(status),
                text: status.textContent.replace(/\s+/g, ' ').trim(),
                style: style(status, ['font-size', 'line-height', 'font-weight', 'color']),
              }
            : null
        })(),
      },
      band: {
        rect: rect(band),
        bottom_y: band ? Math.round(band.getBoundingClientRect().bottom) : null,
        overline: rect(document.querySelector('.band-scope')),
        items: navItems.map((el) => ({
          label: el.textContent.replace(/\s+/g, ' ').trim(),
          current: el.getAttribute('aria-current') === 'page',
          rect: rect(el),
        })),
        nav: rect(nav),
        actions: rect(bandActions),
        style: style(band, ['height', 'border-bottom-color', 'background-color']),
      },
      content: {
        rect: rect(content),
        left: content ? Math.round(content.getBoundingClientRect().left) : null,
        right: content ? Math.round(content.getBoundingClientRect().right) : null,
        style: style(content, ['padding-top', 'padding-left', 'padding-right']),
      },
      control_row: {
        rect: rect(controlRow),
        top: controlRow ? Math.round(controlRow.getBoundingClientRect().top) : null,
        height: controlRow ? Math.round(controlRow.getBoundingClientRect().height) : null,
      },
      controls: {
        rect: rect(controls),
        first_control: rect(firstControl),
      },
      action: {
        rect: rect(action),
        label: action ? action.textContent.replace(/\s+/g, ' ').trim() : null,
        style: style(action, [
          'height',
          'padding-left',
          'padding-right',
          'border-radius',
          'font-size',
          'font-weight',
          'background-color',
          'color',
        ]),
      },
      table: {
        card: rect(card),
        top: card ? Math.round(card.getBoundingClientRect().top) : null,
        head: rect(head),
        head_top: head ? Math.round(head.getBoundingClientRect().top) : null,
        first_row: rect(firstRow),
        first_row_top: firstRow ? Math.round(firstRow.getBoundingClientRect().top) : null,
        second_row_top: secondRow ? Math.round(secondRow.getBoundingClientRect().top) : null,
        row_pitch:
          firstRow && secondRow
            ? Math.round((secondRow.getBoundingClientRect().top - firstRow.getBoundingClientRect().top) * 10) / 10
            : null,
        columns: ths.map((th) => ({
          text: th.textContent.replace(/\s+/g, ' ').trim(),
          rect: rect(th),
        })),
        scroll_width: tableScroll ? tableScroll.scrollWidth : null,
        client_width: tableScroll ? tableScroll.clientWidth : null,
        horizontal_overflow_px: tableScroll ? tableScroll.scrollWidth - tableScroll.clientWidth : null,
      },
      count_chip: {
        rect: rect(chip),
        visible_text: chip ? visibleText(chip) : null,
        title: chip ? chip.getAttribute('title') : null,
        center_y: chip
          ? Math.round((chip.getBoundingClientRect().top + chip.getBoundingClientRect().bottom) / 2)
          : null,
        head_center_y: head
          ? Math.round((head.getBoundingClientRect().top + head.getBoundingClientRect().bottom) / 2)
          : null,
        gap_to_nearest_header_label: headerGap,
        style: style(chip, [
          'height',
          'padding-left',
          'border-radius',
          'font-size',
          'font-weight',
          'background-color',
          'color',
          'border-top-color',
        ]),
      },
      controls_style: select
        ? style(select, ['height', 'border-radius', 'font-size', 'padding-left', 'padding-right', 'color'])
        : style(segment, ['height', 'border-radius', 'font-size', 'font-weight', 'background-color']),
      document: {
        scroll_width: document.documentElement.scrollWidth,
        inner_width: window.innerWidth,
        scroll_height: document.documentElement.scrollHeight,
        inner_height: window.innerHeight,
      },
      scroll_pane: {
        rect: rect(scroll),
        overflow_px: scroll ? scroll.scrollWidth - scroll.clientWidth : null,
      },
      h1: (() => {
        const h1 = document.querySelector('h1')
        if (!h1) return null
        const box = h1.getBoundingClientRect()
        const s = getComputedStyle(h1)
        return {
          text: h1.textContent.trim(),
          width: Math.round(box.width),
          height: Math.round(box.height),
          position: s.position,
          visible: box.width > 2 || box.height > 2,
        }
      })(),
      content_headings: [
        ...(pageEl ? pageEl.querySelectorAll('h1,h2,h3') : []),
      ].map((el) => ({
        tag: el.tagName,
        text: el.textContent.trim(),
        width: Math.round(el.getBoundingClientRect().width),
      })),
    }
  })

  const shotName = `${state.screen}-${state.width}-${state.theme}.png`
  const shotPath = path.join(shotsDir, shotName)
  await page.screenshot({ path: shotPath, animations: 'disabled' })
  const buffer = fs.readFileSync(shotPath)
  const size = pngSize(buffer)
  const hash = crypto.createHash('sha256').update(buffer).digest('hex')

  const today =
    state.screen === 'vaccinations'
      ? TODAY.vaccinations[state.width]
      : TODAY.appointments[state.width]
  const delta = {
    table_top: round(metrics.table.top - today.tableTop),
    first_row: round(metrics.table.first_row_top - today.firstRow),
    table_card_top_px: `${today.tableTop} → ${metrics.table.top} (${round(metrics.table.top - today.tableTop)} px)`,
    first_data_row_px: `${today.firstRow} → ${metrics.table.first_row_top} (${round(metrics.table.first_row_top - today.firstRow)} px)`,
    action_top: round(metrics.action.rect.top - today.action.top),
    action_left: round(metrics.action.rect.left - today.action.left),
    action_size: `${today.action.width}×${today.action.height} → ${metrics.action.rect.width}×${metrics.action.rect.height}`,
    count_line_today: `today's right-aligned count sits at x ${today.count.left}–${today.count.left + today.count.width}, y ${today.count.top}–${today.count.top + today.count.height}`,
  }

  const ref = BAND_REFERENCE[`${state.screen}-${state.width}`]
  const navMatch = metrics.band.items.map((item, index) => {
    const expected = ref.nav[index]
    return {
      label: item.label,
      current: item.current,
      mine_left: item.rect.left,
      app_left: expected ? expected.left : null,
      left_delta: expected ? round(item.rect.left - expected.left) : null,
      mine_width: item.rect.width,
      app_width: expected ? expected.width : null,
      width_delta: expected ? round(item.rect.width - expected.width) : null,
    }
  })
  const bandMatch = {
    reference: 'live production build, same state',
    overline: {
      mine_left: metrics.band.overline.left,
      mine_right: metrics.band.overline.right,
      app_left: ref.overline.left,
      app_right: ref.overline.right,
      left_delta: round(metrics.band.overline.left - ref.overline.left),
      right_delta: round(metrics.band.overline.right - ref.overline.right),
    },
    nav: navMatch,
    actions: {
      mine_left: metrics.band.actions.left,
      app_left: ref.actions.left,
      left_delta: round(metrics.band.actions.left - ref.actions.left),
      mine_right: metrics.band.actions.right,
      app_right: ref.actions.right,
      right_delta: round(metrics.band.actions.right - ref.actions.right),
    },
    max_abs_nav_left_delta: Math.max(...navMatch.map((item) => Math.abs(item.left_delta))),
    max_abs_nav_width_delta: Math.max(...navMatch.map((item) => Math.abs(item.width_delta))),
  }

  measure.states.push({
    screen: state.screen,
    theme: state.theme,
    viewport: `${state.width}×${state.height}`,
    screenshot: `screenshots/${shotName}`,
    band_bottom_y: metrics.band.bottom_y,
    first_content_y: metrics.control_row.top,
    control_row: {
      ...metrics.control_row,
      first_control: metrics.controls.first_control,
      controls_cluster: metrics.controls.rect,
    },
    action: metrics.action,
    table: metrics.table,
    count_chip: metrics.count_chip,
    left_edge_x: {
      content: metrics.content.left,
      first_control: metrics.controls.first_control.left,
      table_card: metrics.table.card.left,
    },
    delta_vs_today: delta,
    sidebar: metrics.sidebar,
    content: metrics.content,
    band: metrics.band,
    band_match: bandMatch,
    select_or_segment_style: metrics.controls_style,
    h1: metrics.h1,
    content_headings: metrics.content_headings,
    document: metrics.document,
    scroll_pane: metrics.scroll_pane,
    checks: {
      external_requests: externalRequests,
      page_errors: pageErrors,
      png_size: `${size.width}×${size.height}`,
      png_ok: size.width === state.width && size.height === state.height,
      sha256: hash,
      visible_screens: metrics.visibleScreens,
      nav_current_count: metrics.band.items.filter((item) => item.current).length,
      count_chip_clears_headers: metrics.count_chip.gap_to_nearest_header_label,
      horizontal_overflow_px: metrics.table.horizontal_overflow_px,
      band_max_nav_delta_px: bandMatch.max_abs_nav_left_delta,
    },
  })

  report.push({
    file: shotName,
    width: size.width,
    height: size.height,
    ok: size.width === state.width && size.height === state.height,
    externalRequests,
    pageErrors,
    hash,
    visibleScreen: metrics.screen,
    bandMaxNavDelta: bandMatch.max_abs_nav_left_delta,
  })

  await page.close()
}

await browser.close()

fs.writeFileSync(path.join(root, 'measure.json'), `${JSON.stringify(measure, null, 2)}\n`)
fs.writeFileSync(path.join(here, 'render-report.json'), `${JSON.stringify({ frames: report }, null, 2)}\n`)

const bad = measure.states.filter(
  (s) =>
    s.checks.png_ok === false ||
    s.checks.external_requests.length > 0 ||
    s.checks.page_errors.length > 0 ||
    s.checks.visible_screens !== 1 ||
    s.checks.nav_current_count !== 1,
)
console.log(`rendered ${measure.states.length} frames`)
for (const s of measure.states) {
  console.log(
    `${s.screen.padEnd(13)} ${s.viewport} ${s.theme.padEnd(5)} table ${String(s.table.top).padStart(3)} ` +
      `(Δ ${String(s.delta_vs_today.table_top).padStart(3)}), row ${String(s.table.first_row_top).padStart(3)}, ` +
      `chip ${s.count_chip.rect.left}-${s.count_chip.rect.right} (${s.count_chip.visible_text}), ` +
      `action ${s.action.rect.width}×${s.action.rect.height} @ ${s.action.rect.left},${s.action.rect.top}, ` +
      `navΔ ${s.band_match.max_abs_nav_left_delta}/${s.band_match.max_abs_nav_width_delta}, ` +
      `table overflow ${s.table.horizontal_overflow_px}`,
  )
}
if (bad.length > 0) {
  console.error('FRAME CHECKS FAILED', bad)
  process.exitCode = 1
} else {
  console.log('all frames pass the self-containment + size + band checks')
}
