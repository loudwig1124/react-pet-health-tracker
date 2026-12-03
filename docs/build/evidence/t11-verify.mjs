// t11 · verify the F1 head-spacing repair (t10) against the approved V1 mockup,
// plus a re-check of the t8 Home chart-row equality.
//
// Runs against a FRESH production build served by `vite preview`. Read-only
// against the app: seeds the same fixtures as e2e/page-head.spec.ts and
// e2e/dashboard.spec.ts, measures the rendered DOM, writes JSON + screenshots.
//
//   pnpm preview --port 4501 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t11-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4501'
const EVIDENCE = 'docs/build/evidence'
const SHOTS = 'docs/build/shots'
fs.mkdirSync(EVIDENCE, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })
const write = (file, payload) =>
  fs.writeFileSync(path.join(EVIDENCE, file), `${JSON.stringify(payload, null, 2)}\n`)

const NOW = new Date()
NOW.setHours(9, 0, 0, 0)
const localDateISO = (offsetDays = 0, from = new Date()) => {
  const date = new Date(from)
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const minutesAfter = (base, offsetMinutes) => new Date(base.getTime() + offsetMinutes * 60_000)

// ------------------------------- fixture A: section heads (e2e page-head) ----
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

// ---------------------------- fixture B: Home chart row (e2e dashboard) ------
const CHART_PETS = [
  { id: 'e2e-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 },
  { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 },
  { id: 'e2e-pet-coco', name: 'Coco', species: 'Dog', weightKg: 8.1 },
]
function dateInNextMonth(day) {
  const base = new Date(NOW)
  base.setDate(1)
  base.setMonth(base.getMonth() + 1)
  base.setDate(day)
  return localDateISO(0, base)
}
const CHART_DATA = {
  vaccinations: [
    {
      id: 't8-dose-overdue',
      petId: 'e2e-pet-bella',
      vaccineName: 'Rabies',
      vaccineTypeId: 'vaccine-rabies',
      vaccinationDate: localDateISO(-400),
      nextDueDate: localDateISO(-35),
    },
    ...[1, 2, 3, 4, 5, 6].map((day, index) => ({
      id: `t8-dose-forward-${index}`,
      petId: 'e2e-pet-bella',
      vaccineName: `Forward vaccine ${index + 1}`,
      vaccineTypeId: null,
      vaccinationDate: localDateISO(-355),
      nextDueDate: dateInNextMonth(day),
    })),
  ],
  appointments: [
    {
      id: 't8-visit-upcoming',
      petId: 'e2e-pet-bella',
      scheduledAt: minutesAfter(NOW, 3 * 24 * 60).toISOString(),
      clinicName: 'Paws & Claws',
      purpose: 'Annual wellness check',
    },
  ],
  journal: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((index) => ({
    id: `t8-journal-${index}`,
    petId: index % 2 === 0 ? 'e2e-pet-bella' : 'e2e-pet-miso',
    kind: 'walk',
    occurredAt: minutesAfter(NOW, -index * 60).toISOString(),
    note: `Chart row journal ${index}`,
  })),
}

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

async function seedSectionFixture(page) {
  const now = new Date().toISOString()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  await writeStore(page, 'owner', [
    {
      id: 'owner',
      name: 'Alex Rivera',
      email: '',
      phone: '',
      address: '',
      createdAt: now,
      updatedAt: now,
    },
  ])
  await writeStore(
    page,
    'pet',
    [BELLA, MISO].map((pet) => ({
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
    })),
  )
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

async function seedChartFixture(page) {
  const now = new Date().toISOString()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  await writeStore(page, 'owner', [
    {
      id: 'owner',
      name: 'Alex Rivera',
      email: '',
      phone: '',
      address: '',
      createdAt: now,
      updatedAt: now,
    },
  ])
  await writeStore(
    page,
    'pet',
    CHART_PETS.map((pet) => ({
      id: pet.id,
      ownerId: 'owner',
      name: pet.name,
      species: pet.species ?? 'Dog',
      breed: null,
      sex: 'unknown',
      dateOfBirth: '2022-04-12',
      weightKg: pet.weightKg ?? 12.4,
      microchip: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'vaccination',
    CHART_DATA.vaccinations.map((dose) => ({
      id: dose.id,
      petId: dose.petId,
      vaccineTypeId: dose.vaccineTypeId,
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
    CHART_DATA.appointments.map((visit) => ({
      id: visit.id,
      petId: visit.petId,
      clinicName: visit.clinicName,
      purpose: visit.purpose,
      scheduledAt: visit.scheduledAt,
      status: 'scheduled',
      completedAt: null,
      cancelReason: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'journal_entry',
    CHART_DATA.journal.map((entry) => ({
      id: entry.id,
      petId: entry.petId,
      kind: entry.kind,
      occurredAt: entry.occurredAt,
      note: entry.note,
      durationMinutes: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
}

const SECTIONS = [
  {
    name: 'appointments',
    path: 'appointments',
    title: 'Appointments',
    ready: 'appointments-table',
    count: 'appointments-count',
    meta: '3 visits',
  },
  {
    name: 'vaccinations',
    path: 'vaccinations',
    title: 'Vaccinations',
    ready: 'vaccinations-table',
    count: 'vaccinations-count',
    meta: '8 doses · 1 overdue',
  },
  {
    name: 'records',
    path: 'records',
    title: 'Health Records',
    ready: 'records-list',
    count: 'records-count',
    meta: '4 notes',
  },
  {
    name: 'journal',
    path: 'journal',
    title: 'Journal',
    ready: 'journal-feed',
    count: 'journal-count',
    meta: '3 entries',
  },
]

// Mockup geometry measured from docs/design/section-pages/v1-page-head/measure.json.
const MOCKUP = {
  '1440-light': {
    vaccinations: {
      headTop: 100,
      headBottom: 156,
      titleBottom: 130,
      metaTop: 138,
      secondaryTop: 180,
      controlTop: 198,
      tableTop: 254,
    },
    appointments: {
      headTop: 100,
      headBottom: 156,
      titleBottom: 130,
      metaTop: 138,
      secondaryTop: 180,
      controlTop: 180,
      tableTop: 236,
    },
  },
  '1024-light': {
    vaccinations: {
      headTop: 100,
      headBottom: 156,
      titleBottom: 130,
      metaTop: 138,
      secondaryTop: 180,
      controlTop: 198,
      tableTop: 254,
    },
    appointments: {
      headTop: 100,
      headBottom: 156,
      titleBottom: 130,
      metaTop: 138,
      secondaryTop: 180,
      controlTop: 180,
      tableTop: 236,
    },
  },
}

function measureSection(page, section) {
  return page.evaluate(
    ({ tableId, countId }) => {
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
      const bandBox = band === null ? null : band.getBoundingClientRect()
      const headBox = head === null ? null : head.getBoundingClientRect()
      const titleBox = title === null ? null : title.getBoundingClientRect()
      const secondaryBox = secondary === null ? null : secondary.getBoundingClientRect()
      const actionBox = action === null ? null : action.getBoundingClientRect()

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

      // In-flow rows that follow the head inside the head group (journal quick-log
      // row and the filter toolbar).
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
            gapFromHeadBottom: headBox === null ? null : round(childBox.top - headBox.bottom),
          })
        }
      }

      const countNode = q(`[data-testid="${countId}"]`)
      const countsInDocument = document.querySelectorAll(`[data-testid="${countId}"]`).length
      const countsInSecondary =
        secondary === null ? 0 : secondary.querySelectorAll('[data-testid$="-count"]').length

      return {
        viewport: { width: window.innerWidth, height: window.innerHeight },
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        band: { box: box(band), bottom: bandBox === null ? null : round(bandBox.bottom) },
        content: {
          box: box(content),
          left: content === null ? null : round(content.getBoundingClientRect().left + 24),
          right: content === null ? null : round(content.getBoundingClientRect().right - 24),
        },
        title: {
          text: text(title),
          box: box(title),
          fontSize: titleStyle?.fontSize ?? null,
          lineHeight: titleStyle?.lineHeight ?? null,
          fontWeight: titleStyle?.fontWeight ?? null,
          letterSpacing: titleStyle?.letterSpacing ?? null,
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
          countsInDocument,
        },
        count: {
          text: text(countNode),
          inMeta: meta !== null && countNode !== null ? meta.contains(countNode) : false,
          inSecondary: secondary !== null && countNode !== null ? secondary.contains(countNode) : false,
          countsInSecondary,
        },
        head: { box: box(head), height: headBox === null ? null : round(headBox.height) },
        action: {
          testid: action?.getAttribute('data-testid') ?? null,
          text: text(action),
          box: box(action),
          centerY: actionBox === null ? null : round(actionBox.top + actionBox.height / 2),
        },
        headCenterY: headBox === null ? null : round(headBox.top + headBox.height / 2),
        secondary: {
          box: box(secondary),
          firstControl,
          controls: controls.slice(0, 8),
          selects: controls.filter((control) => control.tag === 'select'),
          buttons: controls.filter((control) => control.tag === 'button'),
        },
        rowsAfterHead,
        table: {
          testid: tableId,
          isCard: tableElement !== null && tableCard !== tableElement,
          box: box(tableCard),
          top: tableCard === null ? null : round(tableCard.getBoundingClientRect().top),
          right: tableCard === null ? null : round(tableCard.getBoundingClientRect().right),
          scrollWidth: scroller === null ? null : scroller.scrollWidth,
          clientWidth: scroller === null ? null : scroller.clientWidth,
        },
        gaps: {
          headTopFromBand: headBox === null || bandBox === null ? null : round(headBox.top - bandBox.bottom),
          titleToMeta: titleBox === null || metaBox === null ? null : round(metaBox.top - titleBox.bottom),
          headToSecondary: headBox === null || secondaryBox === null ? null : round(secondaryBox.top - headBox.bottom),
          headToFirstRow: headBox === null || rowsAfterHead.length === 0 ? null : rowsAfterHead[0].gapFromHeadBottom,
          metaBaselineToFirstControl:
            metaBaseline === null || firstControlTop === null ? null : round(firstControlTop - metaBaseline),
        },
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    },
    { tableId: section.ready, countId: section.count },
  )
}

async function settle(page, ms = 350) {
  await page.waitForTimeout(ms)
  await page.evaluate(async () => {
    await Promise.all(
      document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    )
  })
}

const browser = await chromium.launch()
const checks = []
const check = (name, pass, detail) => {
  checks.push({ name, pass, detail })
  if (!pass) console.log(`FAIL ${name}: ${JSON.stringify(detail)}`)
}

// ----------------------------------------------- 1 · section head spacing ----
const headFrames = []
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await seedSectionFixture(page)
  for (const state of [
    { width: 1440, height: 900, theme: 'light' },
    { width: 1024, height: 768, theme: 'light' },
  ]) {
    await page.setViewportSize({ width: state.width, height: state.height })
    await page.emulateMedia({ colorScheme: state.theme, reducedMotion: 'reduce' })
    await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'light'))
    for (const section of SECTIONS) {
      await page.goto(`${BASE}/pets/${BELLA.id}/${section.path}`)
      await page.getByTestId(section.ready).waitFor()
      await settle(page)
      const measurement = await measureSection(page, section)
      const file = `t11-head-${state.width}-${state.theme}-${section.name}.png`
      await page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })
      const mockup = MOCKUP[`${state.width}-${state.theme}`]?.[section.name] ?? null
      const deltas =
        mockup === null
          ? null
          : {
              headTop: measurement.head.box?.top - mockup.headTop,
              headBottom: measurement.head.box?.bottom - mockup.headBottom,
              titleBottom: measurement.title.box?.bottom - mockup.titleBottom,
              metaTop: measurement.meta.box?.top - mockup.metaTop,
              secondaryTop: measurement.secondary.box?.top - mockup.secondaryTop,
              controlTop:
                (section.name === 'vaccinations'
                  ? measurement.secondary.selects[0]?.box?.top
                  : measurement.secondary.buttons[0]?.box?.top) - mockup.controlTop,
              tableTop: measurement.table.top - mockup.tableTop,
            }
      headFrames.push({
        file,
        state: `${state.width}-${state.theme}`,
        section: section.name,
        expectedMeta: section.meta,
        mockup,
        deltas,
        measurement,
      })
      console.log(
        `head ${state.width}-${section.name}: title ${measurement.title.box?.top}->${measurement.title.box?.bottom} ` +
          `meta ${measurement.meta.box?.top}->${measurement.meta.box?.bottom} lines=${measurement.meta.lines} ` +
          `head ${measurement.head.box?.top}->${measurement.head.box?.bottom} ` +
          `secondary ${measurement.secondary.box?.top} firstControl ${measurement.secondary.firstControl?.box?.top} ` +
          `table ${measurement.table.top} | gaps title→meta ${measurement.gaps.titleToMeta} head→2nd ${measurement.gaps.headToSecondary} ` +
          `head→firstRow ${measurement.gaps.headToFirstRow} | deltas ${JSON.stringify(deltas)}`,
      )
    }
  }

  // Acceptance checks at 1440 and 1024.
  for (const frame of headFrames) {
    const m = frame.measurement
    const mockup = frame.mockup
    check(`${frame.state}/${frame.section}: title→meta 8px (±1)`, Math.abs((m.gaps.titleToMeta ?? -99) - 8) <= 1, m.gaps.titleToMeta)
    check(
      `${frame.state}/${frame.section}: head→first secondary block 24px (±2)`,
      Math.abs((m.gaps.headToFirstRow ?? -99) - 24) <= 2,
      m.gaps.headToFirstRow,
    )
    check(
      `${frame.state}/${frame.section}: secondary row top ≈180 (Journal toolbar 258)`,
      Math.abs((m.secondary.box?.top ?? 0) - (frame.section === 'journal' ? 258 : 180)) <= 1,
      m.secondary.box?.top,
    )
    if (mockup !== null) {
      const shipped = {
        headTop: m.head.box?.top,
        headBottom: m.head.box?.bottom,
        titleBottom: m.title.box?.bottom,
        metaTop: m.meta.box?.top,
        secondaryTop: m.secondary.box?.top,
        controlTop:
          frame.section === 'vaccinations'
            ? m.secondary.selects[0]?.box?.top
            : m.secondary.buttons[0]?.box?.top,
        tableTop: m.table.top,
      }
      for (const key of ['headTop', 'headBottom', 'titleBottom', 'metaTop', 'secondaryTop', 'controlTop', 'tableTop']) {
        check(
          `${frame.state}/${frame.section}: mockup ${key} within 2px`,
          Math.abs((shipped[key] ?? -99) - mockup[key]) <= 2,
          { actual: shipped[key], mockup: mockup[key] },
        )
      }
      check(
        `${frame.state}/${frame.section}: table ≤ 256 (Vacc 254 / Appts 236)`,
        (m.table.top ?? 999) <= 256,
        m.table.top,
      )
    }
    // Own geometry for the two pages with no mockup counterpart.
    if (frame.section === 'records') {
      check(
        `${frame.state}/records: table top = search-card bottom + 24 (own geometry)`,
        Math.abs((m.table.top ?? 0) - ((m.secondary.box?.bottom ?? 0) + 24)) <= 1,
        { tableTop: m.table.top, secondaryBottom: m.secondary.box?.bottom },
      )
    }
    if (frame.section === 'journal') {
      check(
        `${frame.state}/journal: feed top = filter-toolbar bottom + 16 (own geometry)`,
        Math.abs((m.table.top ?? 0) - ((m.secondary.box?.bottom ?? 0) + 16)) <= 1,
        { feedTop: m.table.top, toolbarBottom: m.secondary.box?.bottom },
      )
      check(
        `${frame.state}/journal: quick-log row top 180 (24 below the head)`,
        Math.abs((m.rowsAfterHead[0]?.box?.top ?? 0) - 180) <= 1,
        m.rowsAfterHead[0]?.box?.top,
      )
    }
    // No regressions.
    check(`${frame.state}/${frame.section}: count only in page-meta`, m.count.inMeta === true && m.count.inSecondary === false && m.count.countsInSecondary === 0 && m.meta.countsInDocument === 1, m.count)
    check(`${frame.state}/${frame.section}: meta is one line`, m.meta.lines === 1, m.meta.lines)
    check(`${frame.state}/${frame.section}: h1 count 1 + no band heading`, m.title.h1Count === 1 && m.title.bandHeadingCount === 0, { h1: m.title.h1Count, band: m.title.bandHeadingCount })
    check(`${frame.state}/${frame.section}: title 24/30 @600`, m.title.fontSize === '24px' && m.title.lineHeight === '30px' && m.title.fontWeight === '600', { fontSize: m.title.fontSize, lineHeight: m.title.lineHeight, weight: m.title.fontWeight })
    check(`${frame.state}/${frame.section}: action 32px high`, m.action.box?.height === 32, m.action.box?.height)
    check(
      `${frame.state}/${frame.section}: action centred on the head`,
      Math.abs((m.action.centerY ?? 0) - (m.headCenterY ?? 0)) <= 1,
      { action: m.action.centerY, head: m.headCenterY },
    )
    const rightReference = frame.section === 'journal' ? m.secondary.box?.right : m.table.right
    check(
      `${frame.state}/${frame.section}: action right = ${frame.section === 'journal' ? 'content/secondary right' : 'table right'}`,
      Math.abs((m.action.box?.right ?? 0) - (rightReference ?? 0)) <= 1,
      { action: m.action.box?.right, reference: rightReference },
    )
    const secondaryOnGutter = Math.abs((m.secondary.box?.left ?? 0) - (m.content.left ?? 0)) <= 1
    const firstControlOnGutter =
      frame.section === 'records' || frame.section === 'journal'
        ? true // the records search card / journal toolbar insets their own controls
        : Math.abs((m.secondary.firstControl?.box?.left ?? -99) - (m.content.left ?? 0)) <= 1
    check(
      `${frame.state}/${frame.section}: secondary row on the 24px gutter`,
      secondaryOnGutter && firstControlOnGutter,
      { secondary: m.secondary.box?.left, firstControl: m.secondary.firstControl?.box?.left, content: m.content.left },
    )
    check(`${frame.state}/${frame.section}: no document overflow`, m.documentOverflow <= 1, m.documentOverflow)
  }
  await context.close()
}

const headPayload = {
  task: 't11-verify-head-spacing',
  capturedAt: new Date().toISOString(),
  base: BASE,
  mockupSource:
    'docs/design/section-pages/v1-page-head/measure.json (rendered mockup geometry) and screenshots/vaccinations|appointments-1440-light.png',
  note:
    'Records/Journal have no mockup counterpart; their own geometry is checked against the implemented rule (Records search card 180→258 + 24, Journal quick-log 180 + filter toolbar 258 + 16 outer gap).',
  frames: headFrames,
  checks,
  summary: {
    total: checks.length,
    passed: checks.filter((entry) => entry.pass).length,
    failed: checks.filter((entry) => !entry.pass).map((entry) => entry.name),
  },
}
write('t11-head-measure.json', headPayload)
console.log(`head checks ${headPayload.summary.passed}/${headPayload.summary.total} pass; failures ${JSON.stringify(headPayload.summary.failed)}`)

// ---------------------------------------- 2 · t8 chart row still holds ------
const chartFrames = []
{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seedChartFixture(page)
  for (const [width, height] of [
    [1920, 1080],
    [1600, 1000],
    [1440, 900],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'light'))
    await page.goto(`${BASE}/`)
    await page.getByTestId('dashboard-counters').waitFor()
    await page.getByTestId('due-forecast').waitFor()
    await page.getByTestId('logging-rhythm').waitFor()
    await page.getByTestId('quick-log').waitFor()
    await page.waitForTimeout(350)
    const facts = await page.evaluate(() => {
      const rect = (selector) => {
        const element = document.querySelector(selector)
        if (element === null) return null
        const box = element.getBoundingClientRect()
        const round = (value) => Math.round(value * 10) / 10
        return { top: round(box.top), bottom: round(box.bottom), left: round(box.left), right: round(box.right), width: round(box.width), height: round(box.height) }
      }
      return {
        greeting: rect('[data-testid="dashboard-greeting-row"]'),
        counters: rect('[data-testid="dashboard-counters"]'),
        quickLog: rect('[data-testid="quick-log"]'),
        charts: rect('[data-testid="dashboard-charts"]'),
        forecast: rect('[data-testid="due-forecast"]'),
        logging: rect('[data-testid="logging-rhythm"]'),
        bars: document.querySelectorAll('[data-testid^="forecast-bar-"]').length,
        loggingPoints: document.querySelectorAll('[data-testid="logging-rhythm"] svg[role="img"] circle[r="2.4"]').length,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
    chartFrames.push({ width, height, facts })
    console.log(
      `chart ${width}: forecast=${facts.forecast?.bottom} logging=${facts.logging?.bottom} row=${facts.charts?.bottom} ` +
        `Δ=${Math.round(((facts.forecast?.bottom ?? 0) - (facts.logging?.bottom ?? 0)) * 10) / 10} ` +
        `greeting=${facts.greeting?.top} counters=${facts.counters?.top} quickLog=${facts.quickLog?.top}`,
    )
  }
  const before = JSON.parse(fs.readFileSync(path.join(SHOTS, 't8-home-charts-before.json'), 'utf8'))
  const chartChecks = []
  for (const frame of chartFrames) {
    const f = frame.facts
    const pre = before.frames.find((entry) => entry.width === frame.width)?.facts ?? null
    const passBottom =
      f.forecast !== null && f.logging !== null && Math.abs(f.forecast.bottom - f.logging.bottom) <= 1 &&
      Math.abs(f.forecast.bottom - f.charts.bottom) <= 1 && Math.abs(f.logging.bottom - f.charts.bottom) <= 1
    chartChecks.push({ width: frame.width, check: 'equal card bottoms', pass: passBottom, detail: { forecast: f.forecast?.bottom, logging: f.logging?.bottom, row: f.charts?.bottom } })
    const passGreeting =
      pre === null ||
      (f.greeting.top === pre.greeting.top && f.greeting.bottom === pre.greeting.bottom &&
        f.counters.top === pre.counters.top && f.counters.bottom === pre.counters.bottom &&
        f.quickLog.top === pre.quickLog.top && f.quickLog.bottom === pre.quickLog.bottom)
    chartChecks.push({ width: frame.width, check: 'greeting/KPI/quick-log unchanged vs pre-fix', pass: passGreeting, detail: pre === null ? null : { before: { greeting: pre.greeting.top, counters: pre.counters.top, quickLog: pre.quickLog.top }, now: { greeting: f.greeting.top, counters: f.counters.top, quickLog: f.quickLog.top } } })
    chartChecks.push({ width: frame.width, check: '7 bars + 10 logging points', pass: f.bars === 7 && f.loggingPoints === 10, detail: { bars: f.bars, points: f.loggingPoints } })
    chartChecks.push({ width: frame.width, check: 'no document overflow', pass: f.documentOverflow <= 1, detail: f.documentOverflow })
    for (const entry of chartChecks.filter((c) => c.width === frame.width && !c.pass)) {
      console.log(`FAIL chart ${width} ${entry.check}: ${JSON.stringify(entry.detail)}`)
    }
  }
  write('t11-chart-row.json', { task: 't11-verify-chart-row', capturedAt: new Date().toISOString(), frames: chartFrames, checks: chartChecks, baseline: 'docs/build/shots/t8-home-charts-before.json' })
  const passed = chartChecks.filter((entry) => entry.pass).length
  console.log(`chart checks ${passed}/${chartChecks.length} pass`)
  await context.close()
}

await browser.close()
console.log('t11 harness done')
