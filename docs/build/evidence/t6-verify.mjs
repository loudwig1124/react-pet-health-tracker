// t6 · verification harness for plan 09 "V1 page head + heading ownership".
//
// Runs against a FRESH production build (`pnpm build`) served by `vite preview`
// on an isolated port. Read-only against the app: it seeds IndexedDB exactly
// like e2e/support/household.ts, measures the rendered DOM, screenshots the
// required states and writes JSON next to this file. No app code is touched.
//
//   pnpm preview --port 4451 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t6-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4451'
const EVIDENCE = 'docs/build/evidence'
const SHOTS = 'docs/build/shots'
fs.mkdirSync(EVIDENCE, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })

const nowISO = () => new Date().toISOString()
const localDateISO = (offsetDays = 0, from = new Date()) => {
  const date = new Date(from)
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const write = (file, payload) =>
  fs.writeFileSync(path.join(EVIDENCE, file), `${JSON.stringify(payload, null, 2)}\n`)

// ---------------------------------------------------------------- fixtures --
const BELLA = {
  id: 'e2e-pet-page-head',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  weightKg: 12.4,
}
const MISO = { id: 'e2e-pet-page-head-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

const VACCINE_NAMES = [
  'Rabies',
  'DHPP',
  'Leptospirosis',
  'Bordetella',
  'Canine influenza',
  'Lyme',
  'Parvovirus',
  'Adenovirus',
]
const BELLA_DOSES = VACCINE_NAMES.map((vaccineName, index) => ({
  id: `e2e-page-head-dose-${index}`,
  petId: BELLA.id,
  vaccineName,
  vaccinationDate: localDateISO(-400 + index),
  nextDueDate: index === 0 ? localDateISO(-35) : localDateISO(300 + index),
}))
const BELLA_VISITS = [
  {
    id: 'e2e-page-head-visit-1',
    petId: BELLA.id,
    scheduledAt: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    purpose: 'Annual wellness check',
  },
  {
    id: 'e2e-page-head-visit-2',
    petId: BELLA.id,
    scheduledAt: new Date(Date.now() + 20 * 86_400_000).toISOString(),
    purpose: 'Booster follow-up',
  },
  {
    id: 'e2e-page-head-visit-3',
    petId: BELLA.id,
    scheduledAt: new Date(Date.now() - 12 * 86_400_000).toISOString(),
    status: 'completed',
    purpose: 'Dental cleaning',
  },
]
const BELLA_RECORDS = ['Ear infection', 'Skin allergy', 'Dental check', 'Weight review'].map(
  (condition, index) => ({
    id: `e2e-page-head-record-${index}`,
    petId: BELLA.id,
    recordedOn: localDateISO(-5 - index * 30),
    condition,
    diagnosis: null,
  }),
)
const JOURNAL = [
  {
    id: 'e2e-page-head-note-1',
    petId: BELLA.id,
    kind: 'walk',
    occurredAt: new Date().toISOString(),
    note: 'Morning park loop',
    durationMinutes: 30,
  },
  {
    id: 'e2e-page-head-note-2',
    petId: BELLA.id,
    kind: 'meds',
    occurredAt: new Date(Date.now() - 3_600_000).toISOString(),
    note: 'Joint chews',
  },
  {
    id: 'e2e-page-head-note-3',
    petId: BELLA.id,
    kind: 'note',
    occurredAt: new Date(Date.now() - 26 * 3_600_000).toISOString(),
    note: 'Slight limp on the left paw',
  },
  {
    id: 'e2e-page-head-note-4',
    petId: MISO.id,
    kind: 'fed',
    occurredAt: new Date(Date.now() - 28 * 3_600_000).toISOString(),
    note: 'Dinner',
  },
]

async function writeStore(page, storeName, rows) {
  await page.evaluate(
    async ({ storeName, rows }) => {
      const request = indexedDB.open('pet-health')
      const connection = await new Promise((resolve, reject) => {
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
      })
      try {
        await new Promise((resolve, reject) => {
          const transaction = connection.transaction(storeName, 'readwrite')
          transaction.onerror = () => reject(transaction.error)
          transaction.oncomplete = () => resolve()
          const store = transaction.objectStore(storeName)
          for (const row of rows) {
            store.put(row)
          }
        })
      } finally {
        connection.close()
      }
    },
    { storeName, rows },
  )
}

async function readAll(page, storeName) {
  return page.evaluate(async (name) => {
    const request = indexedDB.open('pet-health')
    const connection = await new Promise((resolve, reject) => {
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
    try {
      return await new Promise((resolve, reject) => {
        const transaction = connection.transaction(name, 'readonly')
        const rows = transaction.objectStore(name).getAll()
        rows.onsuccess = () => resolve(rows.result)
        rows.onerror = () => reject(rows.error)
      })
    } finally {
      connection.close()
    }
  }, storeName)
}

async function seedPageHead(page) {
  const now = nowISO()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  const owner = [
    {
      id: 'owner',
      name: 'Alex Rivera',
      email: '',
      phone: '',
      address: '',
      createdAt: now,
      updatedAt: now,
    },
  ]
  const petRows = [BELLA, MISO].map((pet) => ({
    id: pet.id,
    ownerId: 'owner',
    name: pet.name,
    species: pet.species ?? 'Dog',
    breed: pet.breed ?? null,
    sex: pet.sex ?? 'unknown',
    dateOfBirth: '2022-04-12',
    weightKg: pet.weightKg ?? 12.4,
    microchip: null,
    createdAt: now,
    updatedAt: now,
  }))
  await writeStore(page, 'owner', owner)
  await writeStore(page, 'pet', petRows)
  await writeStore(
    page,
    'vaccination',
    BELLA_DOSES.map((dose) => ({
      id: dose.id,
      petId: dose.petId,
      vaccineTypeId: null,
      vaccineName: dose.vaccineName,
      vaccinationDate: dose.vaccinationDate,
      nextDueDate: dose.nextDueDate,
      vetName: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'appointment',
    BELLA_VISITS.map((visit) => ({
      id: visit.id,
      petId: visit.petId,
      clinicName: 'Paws & Claws Veterinary Clinic',
      purpose: visit.purpose,
      scheduledAt: visit.scheduledAt,
      status: visit.status ?? 'scheduled',
      completedAt: visit.status === 'completed' ? now : null,
      cancelReason: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'health_record',
    BELLA_RECORDS.map((record) => ({
      id: record.id,
      petId: record.petId,
      recordedOn: record.recordedOn,
      condition: record.condition,
      diagnosis: null,
      treatment: null,
      prescribedMedication: null,
      vetName: null,
      createdAt: now,
    })),
  )
  await writeStore(
    page,
    'journal_entry',
    JOURNAL.map((entry) => ({
      id: entry.id,
      petId: entry.petId,
      kind: entry.kind,
      occurredAt: entry.occurredAt,
      note: entry.note ?? null,
      durationMinutes: entry.durationMinutes ?? null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
}

async function setTheme(page, theme) {
  await page.evaluate((value) => window.localStorage.setItem('pet-health.theme.v1', value), theme)
}
async function settle(page, ms = 320) {
  await page.waitForTimeout(ms)
  await page.evaluate(async () => {
    await Promise.all(
      document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    )
  })
}

// -------------------------------------------------------------- measuring ---
const SECTIONS = [
  {
    name: 'appointments',
    path: 'appointments',
    title: 'Appointments',
    ready: 'appointments-table',
    count: 'appointments-count',
    action: 'appointment-book',
    meta: '3 visits',
  },
  {
    name: 'vaccinations',
    path: 'vaccinations',
    title: 'Vaccinations',
    ready: 'vaccinations-table',
    count: 'vaccinations-count',
    action: 'vaccination-add',
    meta: '8 doses · 1 overdue',
  },
  {
    name: 'records',
    path: 'records',
    title: 'Health Records',
    ready: 'records-list',
    count: 'records-count',
    action: 'record-add',
    meta: '4 notes',
  },
  {
    name: 'journal',
    path: 'journal',
    title: 'Journal',
    ready: 'journal-feed',
    count: 'journal-count',
    action: 'journal-add-header',
    meta: '3 entries',
  },
]

function measureSection(page, section) {
  return page.evaluate(
    ({ tableId, countId, actionId }) => {
      const round = (value) => Math.round(value * 100) / 100
      const q = (selector) => document.querySelector(selector)
      const box = (element) => {
        if (element === null) return null
        const rect = element.getBoundingClientRect()
        return {
          left: round(rect.left),
          top: round(rect.top),
          right: round(rect.right),
          bottom: round(rect.bottom),
          width: round(rect.width),
          height: round(rect.height),
        }
      }
      const text = (element) =>
        element === null ? null : element.textContent.replaceAll(/\s+/gu, ' ').trim()
      const css = (element) => (element === null ? null : getComputedStyle(element))
      const isVisible = (element) => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden'
      }

      const band = q('[data-testid="app-header"]')
      const content = q('[data-testid="app-content"]')
      const head = q('[data-testid="page-head"]')
      const title = q('[data-testid="page-title"]')
      const meta = q('[data-testid="page-meta"]')
      const actions = q('[data-testid="page-actions"]')
      const action = actions?.querySelector('button, a') ?? null
      const secondary = q('[data-testid="page-secondary"]')
      const tableElement = q(`[data-testid="${tableId}"]`)
      const tableCard = tableElement?.closest('div.rounded-xl') ?? tableElement
      const scroller =
        tableElement?.closest('[data-slot="table-container"]') ?? tableElement?.parentElement ?? null
      const titleStyle = css(title)
      const metaStyle = css(meta)
      const metaBox = meta === null ? null : meta.getBoundingClientRect()

      // Baseline of the meta's single line, via canvas font metrics + half-leading.
      let metaBaseline = null
      if (meta !== null && metaStyle !== null) {
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')
        context.font = `${metaStyle.fontStyle} ${metaStyle.fontWeight} ${metaStyle.fontSize} ${metaStyle.fontFamily}`
        const metrics = context.measureText('Hg')
        const lineHeight = Number.parseFloat(metaStyle.lineHeight)
        const halfLeading =
          (lineHeight - (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent)) / 2
        metaBaseline = round(metaBox.top + halfLeading + metrics.fontBoundingBoxAscent)
      }

      // First visible label / input / select / tab / button inside the secondary row.
      const controls = []
      if (secondary !== null) {
        const candidates = secondary.querySelectorAll(
          'label, input, select, button, [role="tab"], [role="radio"], [data-radix-collection-item]',
        )
        for (const element of candidates) {
          if (!isVisible(element)) continue
          controls.push({
            tag: element.tagName.toLowerCase(),
            testid: element.getAttribute('data-testid'),
            text: text(element)?.slice(0, 48) ?? null,
            box: box(element),
          })
        }
      }
      const firstControlTop =
        controls.length === 0 ? null : Math.min(...controls.map((control) => control.box.top))
      const firstControl =
        controls.find((control) => control.box.top === firstControlTop) ?? null

      const countNode = q(`[data-testid="${countId}"]`)
      const countsInDocument = document.querySelectorAll(`[data-testid="${countId}"]`).length
      const countsInSecondary =
        secondary === null ? 0 : secondary.querySelectorAll('[data-testid$="-count"]').length

      const bandBox = band === null ? null : band.getBoundingClientRect()
      const headBox = head === null ? null : head.getBoundingClientRect()

      // Every in-flow row that follows the head inside the same 8 px group.
      const wrapper = head?.parentElement ?? null
      const rowsAfterHead = []
      if (wrapper !== null && head !== null) {
        let seenHead = false
        for (const child of wrapper.children) {
          if (child === head) {
            seenHead = true
            continue
          }
          if (!seenHead) continue
          const style = getComputedStyle(child)
          const childBox = child.getBoundingClientRect()
          if (style.position === 'absolute' || childBox.height <= 0) continue
          rowsAfterHead.push({
            tag: child.tagName.toLowerCase(),
            testid: child.getAttribute('data-testid'),
            text: text(child)?.slice(0, 48) ?? null,
            box: box(child),
            gapFromHeadBottom:
              headBox === null ? null : round(childBox.top - headBox.bottom),
          })
        }
      }
      const titleBox = title === null ? null : title.getBoundingClientRect()
      const secondaryBox = secondary === null ? null : secondary.getBoundingClientRect()

      return {
        viewport: { width: window.innerWidth, height: window.innerHeight },
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        band: { box: box(band), bottom: bandBox === null ? null : round(bandBox.bottom) },
        content: { box: box(content), left: content === null ? null : round(content.getBoundingClientRect().left + 24), right: content === null ? null : round(content.getBoundingClientRect().right - 24) },
        title: {
          text: text(title),
          box: box(title),
          fontSize: titleStyle?.fontSize ?? null,
          lineHeight: titleStyle?.lineHeight ?? null,
          fontWeight: titleStyle?.fontWeight ?? null,
          letterSpacing: titleStyle?.letterSpacing ?? null,
          color: titleStyle?.color ?? null,
          srOnly: title?.className.includes('sr-only') ?? null,
          inBand: title?.closest('[data-testid="app-header"]') !== null,
          h1Count: document.querySelectorAll('h1').length,
          bandHeadingCount: band === null ? null : band.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
        },
        meta: {
          text: text(meta),
          box: box(meta),
          fontSize: metaStyle?.fontSize ?? null,
          lineHeight: metaStyle?.lineHeight ?? null,
          lines:
            metaBox === null || metaStyle === null || Number.parseFloat(metaStyle.lineHeight) === 0
              ? 0
              : Math.round(metaBox.height / Number.parseFloat(metaStyle.lineHeight)),
          baseline: metaBaseline,
          countNodeCount: countNode === null ? 0 : countNode.querySelectorAll(`[data-testid="${countId}"]`).length,
          countsInDocument,
        },
        count: {
          nodeTestId: countNode?.getAttribute('data-testid') ?? null,
          text: text(countNode),
          inMeta: meta !== null && countNode !== null ? meta.contains(countNode) : false,
          inSecondary: secondary !== null && countNode !== null ? secondary.contains(countNode) : false,
          countsInSecondary,
        },
        head: { box: box(head), height: headBox === null ? null : round(headBox.height) },
        action: {
          testid: action?.getAttribute('data-testid') ?? null,
          expectedTestid: actionId,
          text: text(action),
          box: box(action),
          centerY: action === null ? null : round(action.getBoundingClientRect().top + action.getBoundingClientRect().height / 2),
        },
        headCenterY:
          headBox === null ? null : round(headBox.top + headBox.height / 2),
        secondary: {
          box: box(secondary),
          firstControl,
          controls: controls.slice(0, 8),
        },
        table: {
          testid: tableId,
          isCard: tableElement !== null && tableCard !== tableElement,
          box: box(tableCard),
          top: tableCard === null ? null : round(tableCard.getBoundingClientRect().top),
          right: tableCard === null ? null : round(tableCard.getBoundingClientRect().right),
          scrollWidth: scroller === null ? null : scroller.scrollWidth,
          clientWidth: scroller === null ? null : scroller.clientWidth,
          overflowX: scroller === null ? null : getComputedStyle(scroller).overflowX,
        },
        rowsAfterHead,
        firstRowAfterHead: rowsAfterHead[0] ?? null,
        gaps: {
          headTopFromBand: headBox === null || bandBox === null ? null : round(headBox.top - bandBox.bottom),
          titleToMeta: titleBox === null || metaBox === null ? null : round(metaBox.top - titleBox.bottom),
          headToSecondary: headBox === null || secondaryBox === null ? null : round(secondaryBox.top - headBox.bottom),
          metaBaselineToFirstControl:
            metaBaseline === null || firstControlTop === null ? null : round(firstControlTop - metaBaseline),
          metaBottomToFirstControl:
            metaBox === null || firstControlTop === null ? null : round(firstControlTop - metaBox.bottom),
        },
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    },
    { tableId: section.ready, countId: section.count, actionId: section.action },
  )
}

const results = { head: [], routes: [], band: {}, nongoals: {}, overflow: {} }
const browser = await chromium.launch()
console.log(`t6 harness against ${BASE}`)

// ------------------------------------------- 1+3 · heads + 1024 typography ---
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(25_000)
  await seedPageHead(page)

  const fallbackAt1024 = []
  for (const state of [
    { width: 1440, height: 900, theme: 'light' },
    { width: 1440, height: 900, theme: 'dark' },
    { width: 1024, height: 768, theme: 'light' },
  ]) {
    await page.setViewportSize({ width: state.width, height: state.height })
    await page.emulateMedia({ colorScheme: state.theme, reducedMotion: 'reduce' })
    await setTheme(page, state.theme)
    for (const section of SECTIONS) {
      await page.goto(`${BASE}/pets/${BELLA.id}/${section.path}`)
      await page.getByTestId(section.ready).waitFor()
      await settle(page)
      const measurement = await measureSection(page, section)
      const file = `t6-head-${state.width}-${state.theme}-${section.name}.png`
      await page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })
      results.head.push({
        file,
        state: `${state.width}-${state.theme}`,
        section: section.name,
        expectedMeta: section.meta,
        measurement,
      })
      console.log(
        `head ${state.width}-${state.theme}-${section.name}: title=${measurement.title.fontSize}/${measurement.title.lineHeight} ` +
          `meta=${JSON.stringify(measurement.meta.text)} lines=${measurement.meta.lines} ` +
          `head=${measurement.head.box?.top}->${measurement.head.box?.bottom} secondary=${measurement.secondary.box?.top} ` +
          `table=${measurement.table.top} action.right=${measurement.action.box?.right}`,
      )

      if (state.width === 1024) {
        const fallback = await page.evaluate(async (tableId) => {
          const q = (selector) => document.querySelector(selector)
          const title = q('[data-testid="page-title"]')
          if (title === null) return null
          const previous = { fontSize: title.style.fontSize, lineHeight: title.style.lineHeight }
          title.style.fontSize = '20px'
          title.style.lineHeight = '26px'
          void title.offsetHeight
          // The app runs with `transition-property: all` (1e-05s under reduced
          // motion), so an immediate same-task read would still see the start
          // value. Wait two frames so the forced 20/26 typography is laid out.
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))),
          )
          const meta = q('[data-testid="page-meta"]')
          const metaStyle = meta === null ? null : getComputedStyle(meta)
          const metaBox = meta?.getBoundingClientRect() ?? null
          const lineHeight = metaStyle === null ? 0 : Number.parseFloat(metaStyle.lineHeight)
          const tableElement = q(`[data-testid="${tableId}"]`)
          const tableCard = tableElement?.closest('div.rounded-xl') ?? tableElement
          const result = {
            fontSize: '20px',
            lineHeight: '26px',
            metaLines:
              metaBox === null || lineHeight === 0 ? 0 : Math.round(metaBox.height / lineHeight),
            tableTop: tableCard === null ? null : Math.round(tableCard.getBoundingClientRect().top),
          }
          title.style.fontSize = previous.fontSize
          title.style.lineHeight = previous.lineHeight
          return result
        }, section.ready)
        fallbackAt1024.push({ section: section.name, chosen: { fontSize: measurement.title.fontSize, lineHeight: measurement.title.lineHeight, metaLines: measurement.meta.lines, tableTop: measurement.table.top }, fallback })
      }
    }
  }
  results.fallbackAt1024 = fallbackAt1024
  write('t6-head-measure.json', {
    task: 't6-verify',
    base: BASE,
    capturedAt: nowISO(),
    fixture: 'e2e page-head fixture (Bella + Miso): 8 doses · 1 overdue, 3 visits, 4 notes, 3 entries',
    deviceScaleFactor: 1,
    frames: results.head,
    fallbackAt1024,
  })

  // ------------------------------------------------ 2 · one h1 per route ----
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await setTheme(page, 'light')
  const routes = [
    { path: '/', title: 'Home', srOnly: true },
    { path: '/pets', title: 'All pets', srOnly: true },
    { path: `/pets/${BELLA.id}`, title: 'Bella', srOnly: true },
    { path: `/pets/${BELLA.id}/appointments`, title: 'Appointments', srOnly: false },
    { path: `/pets/${BELLA.id}/vaccinations`, title: 'Vaccinations', srOnly: false },
    { path: `/pets/${BELLA.id}/records`, title: 'Health Records', srOnly: false },
    { path: `/pets/${BELLA.id}/journal`, title: 'Journal', srOnly: false },
    { path: '/appointments', title: 'Appointments', srOnly: false },
    { path: '/vaccinations', title: 'Vaccinations', srOnly: false },
    { path: '/records', title: 'Health Records', srOnly: false },
    { path: '/journal', title: 'Journal', srOnly: false },
    { path: '/profile', title: 'Profile', srOnly: true },
    { path: '/settings', title: 'Page not found', srOnly: true },
    { path: '/pets/ghost-pet', title: 'Pet not found', srOnly: true },
    { path: `/pets/${BELLA.id}/health`, title: 'Bella', srOnly: true, redirect: true },
    { path: `/pets/${BELLA.id}/overview`, title: 'Bella', srOnly: true, redirect: true },
    { path: '/pets/deleted-pet', title: 'Pet not found', srOnly: true },
    { path: '/pets/deleted-pet/vaccinations', title: 'Pet not found', srOnly: true },
  ]
  for (const route of routes) {
    await page.goto(`${BASE}${route.path}`)
    if (route.redirect) {
      await page.waitForURL(new RegExp(`/pets/${BELLA.id}$`))
      await page.getByTestId('pet-detail').waitFor()
    }
    await page.getByTestId('page-title').waitFor()
    const fact = await page.evaluate(() => {
      const title = document.querySelector('[data-testid="page-title"]')
      const band = document.querySelector('[data-testid="app-header"]')
      return {
        pathname: window.location.pathname,
        h1Count: document.querySelectorAll('h1').length,
        pageTitleCount: document.querySelectorAll('[data-testid="page-title"]').length,
        titleText: title?.textContent.trim() ?? null,
        srOnly: title?.className.includes('sr-only') ?? null,
        inBand: title?.closest('[data-testid="app-header"]') !== null,
        bandHeadingCount:
          band === null ? null : band.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
        pageHeadCount: document.querySelectorAll('[data-testid="page-head"]').length,
      }
    })
    results.routes.push({ ...route, ...fact })
    console.log(
      `route ${route.path} -> ${fact.pathname}: h1=${fact.h1Count} page-title=${fact.pageTitleCount} ` +
        `text=${JSON.stringify(fact.titleText)} srOnly=${fact.srOnly} bandHeadings=${fact.bandHeadingCount}`,
    )
  }
  write('t6-routes.json', { task: 't6-verify', base: BASE, capturedAt: nowISO(), routes: results.routes })
  await context.close()
}

// ------------------------------------------------- 4 · band vs pre-change ---
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.goto(`${BASE}/`)
  await page.getByTestId('first-run').waitFor()
  await page.getByTestId('first-run-sample').click()
  await page.getByTestId('app-shell').waitFor()
  await page.getByTestId('dashboard-counters').waitFor()
  await page.waitForTimeout(500)

  const measureBand = () =>
    page.evaluate(() => {
      const round = (value) => Math.round(value * 100) / 100
      const q = (selector) => document.querySelector(selector)
      const box = (element) => {
        if (element === null) return null
        const rect = element.getBoundingClientRect()
        return { left: round(rect.left), top: round(rect.top), right: round(rect.right), bottom: round(rect.bottom), width: round(rect.width), height: round(rect.height) }
      }
      const nav = q('[data-testid="topnav"]')
      const header = q('[data-testid="app-header"]')
      const navRight = nav?.getBoundingClientRect().right ?? 0
      const links = [...(nav?.querySelectorAll('a') ?? [])].map((link) => {
        const style = getComputedStyle(link)
        return {
          testId: link.getAttribute('data-testid'),
          label: (link.querySelector('span.truncate')?.textContent ?? '').trim(),
          href: link.getAttribute('href'),
          ariaCurrent: link.getAttribute('aria-current'),
          weight: style.fontWeight,
          fontSize: style.fontSize,
          box: box(link),
          clipped: link.getBoundingClientRect().right > navRight + 0.5,
        }
      })
      const overline = q('[data-testid="page-section"]')
      const householdLink = overline?.querySelector('a') ?? null
      return {
        path: window.location.pathname,
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        viewport: window.innerWidth,
        header: box(header),
        headerHeight: header?.getBoundingClientRect().height ?? null,
        nav: {
          box: box(nav),
          clientWidth: nav?.clientWidth ?? null,
          scrollWidth: nav?.scrollWidth ?? null,
          centerY: nav === null ? null : round(nav.getBoundingClientRect().top + nav.getBoundingClientRect().height / 2),
          lastLinkRight: links.length === 0 ? null : links[links.length - 1].box.right,
          clipped: links.filter((link) => link.clipped).map((link) => link.testId),
          links: links.map(({ clipped: _clipped, ...rest }) => rest),
          linkSignature: links.map(({ testId, label, href, ariaCurrent, weight, fontSize }) => ({ testId, label, href, ariaCurrent, weight, fontSize })),
        },
        overline: {
          text: (overline?.textContent ?? '').replaceAll(/\s+/gu, ''),
          dataBreadcrumb: overline?.getAttribute('data-breadcrumb') ?? null,
          display: overline === null ? null : getComputedStyle(overline).display,
          linkCount: overline?.querySelectorAll('a').length ?? null,
          householdHref: householdLink?.getAttribute('href') ?? null,
          householdLabel: householdLink?.getAttribute('aria-label') ?? null,
          householdFontSize: householdLink === null ? null : getComputedStyle(householdLink).fontSize,
          separatorDisplay:
            overline?.querySelector('.app-breadcrumb-separator') === null
              ? null
              : getComputedStyle(overline.querySelector('.app-breadcrumb-separator')).display,
          petNameDisplay:
            overline?.querySelector('.app-breadcrumb-pet') === null
              ? null
              : getComputedStyle(overline.querySelector('.app-breadcrumb-pet')).display,
        },
        rightCluster: {
          actions: box(q('[data-testid="band-actions"]')),
          search: box(q('[data-testid="header-search"]')),
          theme: box(q('[data-testid="header-theme-toggle"]')),
          avatar: box(q('[data-testid="header-profile"]')),
        },
        marks: {
          petlogMark: document.querySelectorAll('[data-testid="petlog-mark"]').length,
          bandBrand: document.querySelectorAll('[data-testid="band-brand"]').length,
        },
        headerHeadingCount: header?.querySelectorAll('h1,h2,h3,h4,h5,h6').length ?? null,
        h1Count: document.querySelectorAll('h1').length,
        pageTitle: (() => {
          const title = q('[data-testid="page-title"]')
          const rect = title?.getBoundingClientRect() ?? null
          return {
            text: title?.textContent.trim() ?? null,
            width: rect === null ? null : round(rect.width),
            height: rect === null ? null : round(rect.height),
            srOnly: title?.className.includes('sr-only') ?? null,
          }
        })(),
        badges: [...document.querySelectorAll('[data-testid^="nav-badge-"]')].map((badge) => ({
          id: badge.getAttribute('data-testid'),
          count: badge.getAttribute('data-count'),
          visible: badge.getBoundingClientRect().width > 0,
        })),
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        headerOverflow: header === null ? null : header.scrollWidth - header.clientWidth,
      }
    })

  const band = {}
  for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await setTheme(page, theme)
    await page.reload()
    await page.getByTestId('app-shell').waitFor()
    await page.goto(`${BASE}/pets/demo-pet-bella/vaccinations`)
    await page.getByTestId('pet-section-vaccinations').waitFor()
    await settle(page, 420)
    await page.screenshot({ path: path.join(SHOTS, `t6-band-1440-${theme}.png`), animations: 'disabled' })
    band[`1440-${theme}`] = await measureBand()
    console.log(
      `band 1440-${theme}: header=${band[`1440-${theme}`].headerHeight} nav=${band[`1440-${theme}`].nav.clientWidth}/${band[`1440-${theme}`].nav.scrollWidth} ` +
        `lastLink=${band[`1440-${theme}`].nav.lastLinkRight} actions=${band[`1440-${theme}`].rightCluster.actions?.left} ` +
        `headings=${band[`1440-${theme}`].headerHeadingCount}`,
    )
  }

  // 1024 with both badges, pinned to the demo's first upcoming visit day (t24's state).
  await page.setViewportSize({ width: 1440, height: 900 })
  await setTheme(page, 'light')
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
  const appointments = await readAll(page, 'appointment')
  const upcoming = appointments
    .filter((row) => row.status === 'scheduled')
    .map((row) => row.scheduledAt)
    .sort()
  const visitDay = upcoming[0]
  await page.clock.setFixedTime(new Date(visitDay))
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto(`${BASE}/pets/demo-pet-bella/vaccinations`)
  await page.getByTestId('pet-section-vaccinations').waitFor()
  await page.getByTestId('nav-badge-vaccinations').waitFor()
  await settle(page, 420)
  await page.screenshot({ path: path.join(SHOTS, 't6-band-1024-light.png'), animations: 'disabled' })
  band['1024-light'] = await measureBand()
  console.log(
    `band 1024-light: nav=${band['1024-light'].nav.clientWidth}/${band['1024-light'].nav.scrollWidth} lastLink=${band['1024-light'].nav.lastLinkRight} actions=${band['1024-light'].rightCluster.actions?.left}`,
  )

  // Compare with the archived pre-change (t24) evidence.
  const t24Light = JSON.parse(fs.readFileSync(path.join(EVIDENCE, 'verify-t24-light.json'), 'utf8'))
  const t24Dark = JSON.parse(fs.readFileSync(path.join(EVIDENCE, 'verify-t24-dark.json'), 'utf8'))
  const t24Responsive = JSON.parse(fs.readFileSync(path.join(EVIDENCE, 'verify-t24-responsive.json'), 'utf8'))
  const pick = (bandFact) => ({
    headerHeight: bandFact.headerHeight,
    navClientWidth: bandFact.nav.clientWidth,
    navScrollWidth: bandFact.nav.scrollWidth,
    lastLinkRight: bandFact.nav.lastLinkRight,
    actionsLeft: bandFact.rightCluster?.actions?.left ?? bandFact.nav.actionsLeft ?? null,
    current: bandFact.nav.links.find((link) => link.ariaCurrent === 'page')?.testId ?? null,
    navLinkSignature: bandFact.nav.linkSignature ?? bandFact.nav.links.map(({ testId, label, href, ariaCurrent, weight, fontSize }) => ({ testId, label, href, ariaCurrent, weight, fontSize })),
    overlineText: bandFact.overline.text,
    overlineHouseholdHref: bandFact.overline.householdHref ?? bandFact.overline.householdLink?.href ?? null,
    overlineHouseholdFontSize:
      bandFact.overline.householdFontSize ?? bandFact.overline.householdLink?.fontSize ?? null,
    badgeCounts: Object.fromEntries(bandFact.badges.map((badge) => [badge.id, badge.count])),
    documentOverflow: bandFact.documentOverflow,
    headerOverflow: bandFact.headerOverflow,
  })
  const pre = {
    '1440-light': pick(t24Light.petSection),
    '1440-dark': pick(t24Dark.petSection),
    '1024-light': pick(t24Responsive.at1024),
  }
  const deltas = {}
  for (const state of Object.keys(pre)) {
    const current = pick(band[state])
    const delta = {}
    for (const key of Object.keys(pre[state])) {
      const before = pre[state][key]
      const after = current[key]
      delta[key] =
        typeof before === 'number' && typeof after === 'number'
          ? Math.round((after - before) * 100) / 100
          : JSON.stringify(before) === JSON.stringify(after)
            ? 0
            : { before, after }
    }
    deltas[state] = delta
  }
  results.band = {
    current: band,
    preChange: pre,
    deltas,
    files: {
      '1440-light': 'docs/build/shots/t6-band-1440-light.png vs t24-pet-section-1440-light.png',
      '1440-dark': 'docs/build/shots/t6-band-1440-dark.png vs t24-pet-section-1440-dark.png',
      '1024-light': 'docs/build/shots/t6-band-1024-light.png vs t24-band-1024-both-badges-light.png',
    },
  }
  write('t6-band.json', { task: 't6-verify', base: BASE, capturedAt: nowISO(), ...results.band })
  await context.close()
}

// ------------------------------------------------------- 5 · non-goals -----
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.goto(`${BASE}/`)
  await page.getByTestId('first-run').waitFor()
  await page.getByTestId('first-run-sample').click()
  await page.getByTestId('app-shell').waitFor()
  await page.getByTestId('dashboard-counters').waitFor()
  await page.waitForTimeout(400)

  const measureToolbarPage = () =>
    page.evaluate(() => {
      const round = (value) => Math.round(value * 100) / 100
      const q = (selector) => document.querySelector(selector)
      const box = (element) => {
        if (element === null) return null
        const rect = element.getBoundingClientRect()
        return { left: round(rect.left), top: round(rect.top), right: round(rect.right), bottom: round(rect.bottom), width: round(rect.width), height: round(rect.height) }
      }
      const toolbar = q('[data-testid="page-toolbar"]')
      const meta = q('[data-testid="page-meta"]')
      const actions = q('[data-testid="page-actions"]')
      const action = actions?.querySelector('button, a') ?? null
      const title = q('[data-testid="page-title"]')
      const band = q('[data-testid="app-header"]')
      return {
        pathname: window.location.pathname,
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        toolbarCount: document.querySelectorAll('[data-testid="page-toolbar"]').length,
        pageHeadCount: document.querySelectorAll('[data-testid="page-head"]').length,
        toolbar: box(toolbar),
        meta: { text: meta?.textContent.replaceAll(/\s+/gu, ' ').trim() ?? null, box: box(meta), testid: meta?.getAttribute('data-testid') ?? null },
        actions: box(actions),
        action: { text: action?.textContent.replaceAll(/\s+/gu, ' ').trim() ?? null, box: box(action) },
        pageTitle: {
          text: title?.textContent.trim() ?? null,
          srOnly: title?.className.includes('sr-only') ?? null,
          box: box(title),
        },
        bandHeadingCount: band === null ? null : band.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
        h1Count: document.querySelectorAll('h1').length,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })

  for (const state of [
    { width: 1440, height: 900, theme: 'light' },
    { width: 1024, height: 768, theme: 'light' },
  ]) {
    await page.setViewportSize({ width: state.width, height: state.height })
    await page.emulateMedia({ colorScheme: state.theme, reducedMotion: 'reduce' })
    await setTheme(page, state.theme)
    for (const target of [
      { name: 'pets', path: '/pets', ready: 'pets-table' },
      { name: 'profile', path: '/profile', ready: 'page-toolbar' },
    ]) {
      await page.goto(`${BASE}${target.path}`)
      await page.getByTestId(target.ready).waitFor()
      await settle(page, 420)
      const measurement = await measureToolbarPage()
      const file = `t6-nongoal-${state.width}-${state.theme}-${target.name}.png`
      await page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })
      results.nongoals[`${state.width}-${state.theme}-${target.name}`] = { file, ...measurement }
      console.log(
        `non-goal ${state.width}-${state.theme}-${target.name}: toolbar=${measurement.toolbarCount} head=${measurement.pageHeadCount} ` +
          `title=${JSON.stringify(measurement.pageTitle.text)} meta=${JSON.stringify(measurement.meta.text)}`,
      )
    }
  }

  // Appointments 1024 table clip (the pre-existing backlog, preserved).
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await setTheme(page, 'light')
  await page.goto(`${BASE}/pets/demo-pet-bella/appointments`)
  await page.getByTestId('appointments-table').waitFor()
  await settle(page, 420)
  const overflow = await page.evaluate(() => {
    const table = document.querySelector('[data-testid="appointments-table"]')
    const scroller =
      table?.closest('[data-slot="table-container"]') ?? table?.parentElement ?? null
    return {
      scrollWidth: scroller?.scrollWidth ?? null,
      clientWidth: scroller?.clientWidth ?? null,
      hidden: scroller === null ? null : scroller.scrollWidth - scroller.clientWidth,
      overflowX: scroller === null ? null : getComputedStyle(scroller).overflowX,
      purposeText: document.body.textContent.includes('Annual wellness check'),
      purposeRowCount: [...document.querySelectorAll('tbody tr')].length,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  await page.screenshot({ path: path.join(SHOTS, 't6-overflow-1024-appointments.png'), animations: 'disabled' })
  results.overflow = overflow
  write('t6-nongoals.json', {
    task: 't6-verify',
    base: BASE,
    capturedAt: nowISO(),
    note:
      'The pre-change tree is uncommitted and the verifier is barred from git commands, so /pets and /profile are proven unchanged structurally (PageToolbar still rendered, PageHead absent, same meta copy) plus fresh screenshots; the Appointments clip is measured live.',
    pages: results.nongoals,
    appointments1024Clip: overflow,
  })
  console.log(
    `overflow 1024 appointments: ${overflow.scrollWidth}/${overflow.clientWidth} hidden=${overflow.hidden} overflowX=${overflow.overflowX}`,
  )
  await context.close()
}

await browser.close()
console.log('t6 harness done')
