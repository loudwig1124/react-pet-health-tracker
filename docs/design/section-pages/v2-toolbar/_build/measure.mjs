// Measure V2 (unified toolbar) from the rendered page, not from CSS maths.
// Playwright/Chromium, exact viewports, deviceScaleFactor 1, reduced motion.
// Writes ../measure.json. Build-time only; nothing here ships in the mockup.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const fileUrl = pathToFileURL(path.join(root, 'index.html')).href

const STATES = [
  { id: 'vaccinations-1440-light', page: 'vaccinations', theme: 'light', width: 1440, height: 900 },
  { id: 'vaccinations-1440-dark', page: 'vaccinations', theme: 'dark', width: 1440, height: 900 },
  { id: 'vaccinations-1024-light', page: 'vaccinations', theme: 'light', width: 1024, height: 768 },
  { id: 'appointments-1440-light', page: 'appointments', theme: 'light', width: 1440, height: 900 },
  { id: 'appointments-1440-dark', page: 'appointments', theme: 'dark', width: 1440, height: 900 },
  { id: 'appointments-1024-light', page: 'appointments', theme: 'light', width: 1024, height: 768 },
]

const browser = await chromium.launch()
const states = {}

for (const state of STATES) {
  const page = await browser.newPage({
    viewport: { width: state.width, height: state.height },
    deviceScaleFactor: 1,
  })
  const externalRequests = []
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith('file://') && !url.startsWith('data:')) externalRequests.push(url)
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const query = new URLSearchParams({ page: state.page, theme: state.theme })
  await page.goto(`${fileUrl}?${query}`, { waitUntil: 'load' })
  await page.evaluate(async () => {
    if (document.fonts) await document.fonts.ready
  })
  await page.waitForTimeout(100)

  const metrics = await page.evaluate(() => {
    const active = document.querySelector('[data-screen]:not([hidden])')
    const rect = (el) => {
      if (!el) return null
      const b = el.getBoundingClientRect()
      return {
        left: Math.round(b.left * 100) / 100,
        top: Math.round(b.top * 100) / 100,
        right: Math.round(b.right * 100) / 100,
        bottom: Math.round(b.bottom * 100) / 100,
        width: Math.round(b.width * 100) / 100,
        height: Math.round(b.height * 100) / 100,
      }
    }
    const style = (el, properties) => {
      const computed = getComputedStyle(el)
      return Object.fromEntries(properties.map((name) => [name, computed.getPropertyValue(name)]))
    }
    const q = (selector) => active.querySelector(selector)

    const band = document.querySelector('.band')
    const bandRect = band.getBoundingClientRect()
    const content = document.querySelector('.content')
    const toolbar = q('[data-role="toolbar"]')
    const title = q('[data-role="title"]')
    const controls = q('[data-role="controls"]')
    const count = q('[data-role="count"]')
    const action = q('[data-role="action"]')
    const tableCard = q('[data-role="table"]')
    const table = tableCard.querySelector('table')
    const rows = [...table.querySelectorAll('tbody tr')]
    const controlsItems = []
    for (const field of controls.querySelectorAll('.filter-field')) {
      const label = field.querySelector('.filter-label')
      const select = field.querySelector('select')
      controlsItems.push({
        kind: 'filter',
        name: label ? label.textContent.trim() : '',
        labelRect: label ? rect(label) : null,
        rect: rect(select),
        value: select.options[select.selectedIndex].text,
        ...style(select, ['font-size', 'line-height', 'border-color', 'background-color', 'color']),
      })
    }
    for (const group of controls.querySelectorAll('.segmented')) {
      controlsItems.push({
        kind: 'segmented',
        name: group.getAttribute('aria-label'),
        rect: rect(group),
        items: [...group.querySelectorAll('.segment')].map((item) => ({
          label: item.textContent.trim(),
          pressed: item.getAttribute('aria-pressed'),
          rect: rect(item),
        })),
      })
    }
    for (const divider of controls.querySelectorAll('.controls-divider')) {
      controlsItems.push({ kind: 'divider', rect: rect(divider) })
    }

    // Row detection: distinct rounded vertical centres among the four
    // toolbar slots (top edges differ by a few px because the type sizes do).
    const slots = [title, controls, count, action].map((el) => rect(el))
    const tops = [...new Set(slots.map((r) => Math.round(r.top + r.height / 2)))].sort(
      (a, b) => a - b,
    )
    const rowOf = (index) => tops.indexOf(Math.round(slots[index].top + slots[index].height / 2)) + 1
    const slotNames = ['title', 'controls', 'count', 'action']
    const wrapRows = tops.map((centre, rowIndex) => {
      const members = slots
        .map((box, index) => ({ name: slotNames[index], box, index }))
        .filter((member) => rowOf(member.index) === rowIndex + 1)
      return {
        row: rowIndex + 1,
        centerY: centre,
        items: members.map((member) => member.name),
        itemRects: Object.fromEntries(members.map((member) => [member.name, member.box])),
        horizontalGapsPx: members.slice(1).map((member, index) => {
          const previous = members[index]
          return {
            between: [previous.name, member.name],
            px: Math.round((member.box.left - previous.box.right) * 100) / 100,
          }
        }),
      }
    })
    const contentStyle = getComputedStyle(content)
    const contentColumn = {
      left: rect(content).left + parseFloat(contentStyle.paddingLeft),
      right: rect(content).right - parseFloat(contentStyle.paddingRight),
    }
    contentColumn.width = Math.round((contentColumn.right - contentColumn.left) * 100) / 100
    contentColumn.left = Math.round(contentColumn.left * 100) / 100
    contentColumn.right = Math.round(contentColumn.right * 100) / 100

    // What a single row would need at this type size (measured, not derived).
    const toolbarStyle = getComputedStyle(toolbar)
    const columnGap = parseFloat(toolbarStyle.columnGap) || 0
    const oneRowDemand =
      rect(title).width + rect(controls).width + rect(count).width + rect(action).width + columnGap * 3

    // Cost of the first tightening lever: drop "· 1 pet" from the count.
    const probe = document.createElement('span')
    probe.textContent = ' · 1 pet'
    probe.style.position = 'absolute'
    probe.style.visibility = 'hidden'
    probe.style.whiteSpace = 'nowrap'
    count.appendChild(probe)
    const petFragmentWidth = probe.getBoundingClientRect().width
    probe.remove()
    const captionCutWidth = [...controls.querySelectorAll('.filter-label')].reduce((sum, label) => {
      const gap = parseFloat(getComputedStyle(label.parentElement).columnGap) || 0
      return sum + label.getBoundingClientRect().width + gap
    }, 0)

    const intersects = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5
    const overlaps = []
    for (let i = 0; i < slots.length; i += 1) {
      for (let j = i + 1; j < slots.length; j += 1) {
        if (intersects(slots[i], slots[j])) overlaps.push([i, j])
      }
    }

    return {
      page: active.dataset.screen,
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      viewport: { width: window.innerWidth, height: window.innerHeight },
      devicePixelRatio: window.devicePixelRatio,
      band: {
        rect: rect(band),
        bottom: Math.round(bandRect.bottom * 100) / 100,
        borderBottomPx: parseFloat(getComputedStyle(band).borderBottomWidth),
      },
      content: rect(content),
      contentColumn,
      toolbar: {
        rect: rect(toolbar),
        height: rect(toolbar).height,
        display: toolbarStyle.display,
        gridTemplateAreas: toolbarStyle.gridTemplateAreas,
        columnGap,
        rowGap: parseFloat(toolbarStyle.rowGap) || 0,
        rowCount: tops.length,
        rowCenters: tops,
        rows: wrapRows,
        oneRowDemandPx: Math.round(oneRowDemand * 100) / 100,
        columnWidthPx: rect(toolbar).width,
        shortfallPx: Math.round((oneRowDemand - rect(toolbar).width) * 100) / 100,
      },
      title: {
        text: title.textContent.trim(),
        rect: rect(title),
        ...style(title, ['font-size', 'line-height', 'font-weight', 'letter-spacing', 'color']),
      },
      controls: {
        rect: rect(controls),
        gapPx: parseFloat(getComputedStyle(controls).columnGap) || 0,
        items: controlsItems,
      },
      count: {
        text: count.textContent.trim().replace(/\s+/g, ' '),
        rect: rect(count),
        ...style(count, ['font-size', 'line-height', 'color', 'font-variant-numeric']),
      },
      action: {
        label: action.textContent.trim(),
        rect: rect(action),
        button: (() => {
          const button = action.querySelector('.btn')
          return {
            rect: rect(button),
            ...style(button, ['font-size', 'line-height', 'background-color', 'color', 'border-radius']),
          }
        })(),
      },
      table: {
        rect: rect(tableCard),
        top: rect(tableCard).top,
        right: rect(tableCard).right,
        tableWidth: rect(table).width,
        header: rect(table.querySelector('thead tr')),
        firstRow: rect(rows[0]),
        rowCount: rows.length,
        scroll: (() => {
          const box = tableCard.querySelector('.table-scroll')
          return {
            scrollWidth: box.scrollWidth,
            clientWidth: box.clientWidth,
            overflowPx: box.scrollWidth - box.clientWidth,
          }
        })(),
        ...style(tableCard, ['border-radius', 'border-color', 'background-color']),
      },
      gaps: {
        bandToToolbarPx: Math.round((rect(toolbar).top - bandRect.bottom) * 100) / 100,
        toolbarToTablePx: Math.round((rect(tableCard).top - rect(toolbar).bottom) * 100) / 100,
        rowGapPx: wrapRows.length > 1 ? wrapRows[1].centerY - wrapRows[0].centerY - 32 : 0,
        titleToActionPx: Math.round((rect(action).left - rect(title).right) * 100) / 100,
        actionToColumnRightPx: Math.round((contentColumn.right - rect(action).right) * 100) / 100,
        countToColumnRightPx: Math.round((contentColumn.right - rect(count).right) * 100) / 100,
        tableToColumnRightPx: Math.round((contentColumn.right - rect(tableCard).right) * 100) / 100,
        titleToColumnLeftPx: Math.round((rect(title).left - contentColumn.left) * 100) / 100,
        tableToColumnLeftPx: Math.round((rect(tableCard).left - contentColumn.left) * 100) / 100,
      },
      countPetFragmentPx: Math.round(petFragmentWidth * 100) / 100,
      captionCutPx: Math.round(captionCutWidth * 100) / 100,
      oneRowDemandAfterPetCutPx: Math.round((oneRowDemand - petFragmentWidth) * 100) / 100,
      oneRowDemandAfterPetAndCaptionCutPx:
        Math.round((oneRowDemand - petFragmentWidth - captionCutWidth) * 100) / 100,
      overlaps,
      horizontalOverflowPx: document.documentElement.scrollWidth - window.innerWidth,
      externalRequests: [],
    }
  })
  metrics.externalRequests = externalRequests
  states[state.id] = metrics
  console.log(
    `${state.id}: band=${metrics.band.bottom} toolbar=${metrics.toolbar.rect.height}` +
      ` rows=${metrics.toolbar.rowCount} demand=${metrics.toolbar.oneRowDemandPx}/${metrics.toolbar.columnWidthPx}` +
      ` title=${metrics.title.rect.width}x${metrics.title.rect.height}` +
      ` tableTop=${metrics.table.top} tableRight=${metrics.table.right}` +
      ` overlaps=${metrics.overlaps.length} overflow=${metrics.horizontalOverflowPx}`,
  )
  await page.close()
}

await browser.close()

const required = [1440, 1024]
const tables = {
  'toolbarHeightPx': Object.fromEntries(
    required.map((width) => {
      const hit = STATES.find((state) => state.width === width && state.page === 'vaccinations')
      return [width, states[hit.id].toolbar.rect.height]
    }),
  ),
  'toolbarHeightAppointmentsPx': Object.fromEntries(
    required.map((width) => {
      const hit = STATES.find((state) => state.width === width && state.page === 'appointments')
      return [width, states[hit.id].toolbar.rect.height]
    }),
  ),
  'tableTopY': Object.fromEntries(
    required.map((width) => [
      width,
      {
        vaccinations: states[`vaccinations-${width}-light`].table.top,
        appointments: states[`appointments-${width}-light`].table.top,
      },
    ]),
  ),
}

const measure = {
  variant: 'v2-unified-toolbar',
  generatedAt: new Date().toISOString(),
  source: 'docs/design/section-pages/v2-toolbar/index.html (rendered from file://)',
  deviceScaleFactor: 1,
  viewports: {
    desktop: { width: 1440, height: 900 },
    floor: { width: 1024, height: 768 },
  },
  reference: {
    frames: [
      'docs/build/shots/t24-pet-section-1440-light.png',
      'docs/build/shots/t24-pet-section-1440-dark.png',
      'docs/build/shots/t24-band-1024-both-badges-light.png',
    ],
    note: 'Numbers read off the shipped PNGs above; they are the "before" side of the deltas.',
    current: {
      bandBottomY: 76,
      contentTopY: 100,
      contentLeftX: { 1440: 304, 1024: 272 },
      contentRightX: { 1440: 1416, 1024: 1000 },
      /** The orphan primary action (button box inferred from its fill). */
      primaryActionRect: { left: 1267, top: 100, right: 1416, bottom: 132 },
      filterLabelTopY: 157,
      filterSelectRect: { left: 304, top: 174, right: 429, bottom: 205 },
      countInkRect: { left: 1254, top: 192, right: 1415, bottom: 204 },
      tableTopY: { 1440: 230, 1024: 230 },
      headerStackPx: { 1440: 130, 1024: 130 },
    },
  },
  summary: {
    bandBottomY: 76,
    ...tables,
    singleRowAt1440: states['vaccinations-1440-light'].toolbar.rowCount === 1,
    wrappedAt1024: states['vaccinations-1024-light'].toolbar.rowCount === 2,
    wrappedAppointmentsAt1024: states['appointments-1024-light'].toolbar.rowCount === 2,
    tableTopGainPx: {
      vaccinations: {
        1440: 230 - states['vaccinations-1440-light'].table.top,
        1024: 230 - states['vaccinations-1024-light'].table.top,
      },
      appointments: {
        1440: 230 - states['appointments-1440-light'].table.top,
        1024: 230 - states['appointments-1024-light'].table.top,
      },
    },
    headerStackAfterPx: {
      vaccinations: {
        1440: states['vaccinations-1440-light'].table.top - 100,
        1024: states['vaccinations-1024-light'].table.top - 100,
      },
      appointments: {
        1440: states['appointments-1440-light'].table.top - 100,
        1024: states['appointments-1024-light'].table.top - 100,
      },
    },
    /** Count right edge relative to the content column, 1440 vs the old PNG. */
    countRightShiftPx: {
      oldRightX: 1415,
      newRightX: states['vaccinations-1440-light'].count.rect.right,
      shift: Math.round((1415 - states['vaccinations-1440-light'].count.rect.right) * 100) / 100,
    },
    wrapPolicy: {
      vaccinationsOptIn: true,
      appointmentsOptIn: false,
      vaccinationsOneRowDemandPx: states['vaccinations-1024-light'].toolbar.oneRowDemandPx,
      vaccinationsColumnPx: states['vaccinations-1024-light'].toolbar.columnWidthPx,
      appointmentsOneRowDemandPx: states['appointments-1024-light'].toolbar.oneRowDemandPx,
      appointmentsColumnPx: states['appointments-1024-light'].toolbar.columnWidthPx,
      tableOverflowPx: Object.fromEntries(
        Object.entries(states).map(([id, state]) => [id, state.table.scroll.overflowPx]),
      ),
      breakpointPx: 1180,
      why:
        'Vaccinations row needs 847.88px > 728px column, so it takes the two-line masthead; ' +
        'Appointments needs 629.45px < 728px, so the tabs and the count stay on one line.',
    },
    actionRightAlignsWithTable: Object.fromEntries(
      Object.entries(states).map(([id, state]) => [
        id,
        state.gaps.actionToColumnRightPx === 0 && state.gaps.tableToColumnRightPx === 0,
      ]),
    ),
    countRightAlignsWithTable: Object.fromEntries(
      Object.entries(states).map(([id, state]) => [id, state.gaps.countToColumnRightPx === 0]),
    ),
    overlaps: Object.fromEntries(Object.entries(states).map(([id, state]) => [id, state.overlaps.length])),
    horizontalOverflow: Object.fromEntries(
      Object.entries(states).map(([id, state]) => [id, state.horizontalOverflowPx]),
    ),
  },
  states,
}

fs.writeFileSync(path.join(root, 'measure.json'), JSON.stringify(measure, null, 2) + '\n')
console.log('\nwrote measure.json')
