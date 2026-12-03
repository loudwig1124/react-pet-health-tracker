/**
 * Plan 09 · V1 page head and heading ownership.
 *
 * Covers the two coupled changes on the shipped build:
 *   1. the four section pages render the V1 head — visible `h1` + one 13/18
 *      meta line on the left, the page's primary action right-aligned and
 *      vertically centred on the head, the secondary row re-anchored to the
 *      24 px gutter, and the count in the meta (never in the secondary row);
 *   2. every route owns exactly one `h1`, carries `page-title`, and the band
 *      renders none.
 *
 * Also the evidence harness for the delivery: the twelve section frames
 * (1440 light/dark, 1024 light) and the measured head/table geometry land in
 * `docs/build/shots/` next to the reference stills.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { localDateISO, openApp } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedJournalEntry, type SeedPet } from './support/household'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS, { recursive: true })

const BELLA: SeedPet = {
  id: 'e2e-pet-page-head',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  weightKg: 12.4,
}
const MISO: SeedPet = { id: 'e2e-pet-page-head-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

const SECTIONS = [
  {
    name: 'appointments',
    path: 'appointments',
    title: 'Appointments',
    ready: 'appointments-table',
    count: 'appointments-count',
  },
  {
    name: 'vaccinations',
    path: 'vaccinations',
    title: 'Vaccinations',
    ready: 'vaccinations-table',
    count: 'vaccinations-count',
  },
  {
    name: 'records',
    path: 'records',
    title: 'Health Records',
    ready: 'records-list',
    count: 'records-count',
  },
  {
    name: 'journal',
    path: 'journal',
    title: 'Journal',
    ready: 'journal-feed',
    count: 'journal-count',
  },
] as const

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

/** One overdue vaccine, seven current ones: 8 rows, `8 doses · 1 overdue`. */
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
    status: 'completed' as const,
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

const JOURNAL_ENTRIES: SeedJournalEntry[] = [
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

async function seedPageHead(page: Page): Promise<void> {
  await seedHousehold(page, {
    pets: [BELLA, MISO],
    vaccinations: BELLA_DOSES,
    appointments: BELLA_VISITS,
    records: BELLA_RECORDS,
    journal: JOURNAL_ENTRIES,
  })
}

/** The meta line each scoped section must show under plan 09 §Meta. */
const META_TEXT: Record<string, string> = {
  appointments: '3 visits',
  vaccinations: '8 doses · 1 overdue',
  records: '4 notes',
  journal: '3 entries',
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

/**
 * Everything the acceptance criteria ask for, measured from the rendered DOM:
 * the head block, the title's type, the one-line meta, the action's right edge
 * and vertical centre, the secondary row's gutter anchor, and the table top.
 */
async function measureSection(page: Page, tableTestId: string) {
  return page.evaluate((tableId) => {
    const query = (selector: string): HTMLElement | null =>
      document.querySelector<HTMLElement>(selector)
    const rect = (element: HTMLElement | null): Box | null => {
      if (element === null) {
        return null
      }
      const box = element.getBoundingClientRect()
      return {
        left: box.left,
        right: box.right,
        top: box.top,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      }
    }
    // A card-wrapped table's "top"/"right" is the card's border box — the same
    // quantity the design round measured (230/212 baselines). Records is a
    // page-surface table with no card, and Journal's primary block is the feed.
    const tableElement = query(`[data-testid="${tableId}"]`)
    const tableCard = tableElement?.closest<HTMLElement>('div.rounded-xl') ?? tableElement
    const container =
      tableElement?.closest<HTMLElement>('[data-slot="table-container"]') ?? tableElement
    const title = query('[data-testid="page-title"]')
    const meta = query('[data-testid="page-meta"]')
    const head = query('[data-testid="page-head"]')
    const actions = query('[data-testid="page-actions"]')
    const actionButton = actions?.querySelector<HTMLElement>('button, a') ?? null
    const secondary = query('[data-testid="page-secondary"]')
    const quickLog = query('[data-testid="quick-log"]')
    const band = query('[data-testid="app-header"]')
    const content = query('[data-testid="app-content"]')
    const titleStyle = title === null ? null : getComputedStyle(title)
    const metaStyle = meta === null ? null : getComputedStyle(meta)
    const actionBox = actionButton?.getBoundingClientRect() ?? null
    const headBox = head?.getBoundingClientRect() ?? null
    const metaBox = meta?.getBoundingClientRect() ?? null
    const lineHeight = metaStyle === null ? 0 : Number.parseFloat(metaStyle.lineHeight)
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      bandBottom: band?.getBoundingClientRect().bottom ?? null,
      contentLeft: content === null ? null : content.getBoundingClientRect().left + 24,
      contentRight: content === null ? null : content.getBoundingClientRect().right - 24,
      title: {
        text: title?.textContent?.trim() ?? null,
        box: rect(title),
        fontSize: titleStyle?.fontSize ?? null,
        lineHeight: titleStyle?.lineHeight ?? null,
        fontWeight: titleStyle?.fontWeight ?? null,
        color: titleStyle?.color ?? null,
        srOnly: title?.className.includes('sr-only') ?? false,
        inBand: title?.closest('[data-testid="app-header"]') !== null,
        h1Count: document.querySelectorAll('h1').length,
      },
      meta: {
        text: (meta?.textContent ?? '').replaceAll(/\s+/gu, ' ').trim(),
        box: rect(meta),
        fontSize: metaStyle?.fontSize ?? null,
        lineHeight: metaStyle?.lineHeight ?? null,
        lines: metaBox === null || lineHeight === 0 ? 0 : Math.round(metaBox.height / lineHeight),
        inPageMeta: meta !== null,
      },
      head: { box: rect(head), height: headBox?.height ?? null },
      action: {
        box: rect(actionButton),
        centerY: actionBox === null ? null : actionBox.top + actionBox.height / 2,
      },
      headCenterY: headBox === null ? null : headBox.top + headBox.height / 2,
      secondary: rect(secondary),
      quickLogTop: quickLog?.getBoundingClientRect().top ?? null,
      table: {
        top: tableCard?.getBoundingClientRect().top ?? null,
        right: tableCard?.getBoundingClientRect().right ?? null,
        bottom: tableCard?.getBoundingClientRect().bottom ?? null,
        scrollWidth: container?.scrollWidth ?? null,
        clientWidth: container?.clientWidth ?? null,
        overflowX: container === null ? null : getComputedStyle(container).overflowX,
      },
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      countInMeta: meta?.querySelector('[data-testid$="-count"]') !== null,
    }
  }, tableTestId)
}

type SectionMeasurement = Awaited<ReturnType<typeof measureSection>>

/** Wait for the 200 ms page-in transform to finish so geometry is exact. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await Promise.all(
      document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    )
  })
}

/**
 * The revised plan 09 spacing follows the approved V1 mockup: 8 px title→meta
 * and 24 px head→secondary land the table tops at 254 (Vaccinations) / 236
 * (Appointments) at both 1440 and 1024, with the owner's tolerance of ≤ 256.
 * Records carries a taller search card and Journal has no table; both are
 * measured and reported against their own geometry instead of this pair.
 */
function tableTopGate(section: string): number | null {
  return section === 'appointments' || section === 'vaccinations' ? 256 : null
}
const TABLE_TARGET: Record<string, number | null> = {
  appointments: 236,
  vaccinations: 254,
  records: null,
  journal: null,
}

interface FrameRecord {
  file: string
  state: string
  section: string
  viewport: { width: number; height: number }
  theme: string
  measurement: SectionMeasurement
}

const frames: FrameRecord[] = []
const typeEvidence: Record<string, unknown>[] = []

test.describe('V1 page head (plan 09)', () => {
  test('every route owns exactly one h1; the band owns none', async ({ page }) => {
    await seedHousehold(page, { pets: [BELLA, MISO] })

    const routes: { path: string; title: string; srOnly: boolean }[] = [
      { path: '/', title: 'Home', srOnly: true },
      { path: '/pets', title: 'All pets', srOnly: true },
      { path: '/appointments', title: 'Appointments', srOnly: false },
      { path: '/vaccinations', title: 'Vaccinations', srOnly: false },
      { path: '/records', title: 'Health Records', srOnly: false },
      { path: '/journal', title: 'Journal', srOnly: false },
      { path: '/profile', title: 'Profile', srOnly: true },
      { path: '/settings', title: 'Page not found', srOnly: true },
      { path: `/pets/${BELLA.id}`, title: 'Bella', srOnly: true },
      { path: `/pets/${BELLA.id}/appointments`, title: 'Appointments', srOnly: false },
      { path: `/pets/${BELLA.id}/vaccinations`, title: 'Vaccinations', srOnly: false },
      { path: `/pets/${BELLA.id}/records`, title: 'Health Records', srOnly: false },
      { path: `/pets/${BELLA.id}/journal`, title: 'Journal', srOnly: false },
      // The two legacy deep links redirect onto the pet home, which owns its h1.
      { path: `/pets/${BELLA.id}/health`, title: 'Bella', srOnly: true },
      { path: `/pets/${BELLA.id}/overview`, title: 'Bella', srOnly: true },
    ]

    for (const route of routes) {
      await openApp(page, route.path)
      if (route.path.endsWith('/health') || route.path.endsWith('/overview')) {
        await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}$`))
        await expect(page.getByTestId('pet-detail')).toBeVisible()
      }
      const h1Count = await page.locator('h1').count()
      expect(h1Count, `${route.path}: exactly one h1`).toBe(1)
      const title = page.getByTestId('page-title')
      await expect(title, `${route.path}: single page-title`).toHaveCount(1)
      await expect(title, `${route.path}: old string`).toHaveText(route.title)
      await expect(
        page.getByTestId('app-header').getByTestId('page-title'),
        `${route.path}: no heading in the band`,
      ).toHaveCount(0)
      const srOnly = await title.evaluate((element) => element.className.includes('sr-only'))
      expect(srOnly, `${route.path}: visible only where the design puts it`).toBe(route.srOnly)
    }

    // A pet that has left the household still gets one owned heading.
    for (const path of ['/pets/deleted-pet', '/pets/deleted-pet/vaccinations']) {
      await openApp(page, path)
      expect(await page.locator('h1').count(), `${path}: one h1`).toBe(1)
      await expect(page.getByTestId('page-title')).toHaveText('Pet not found')
    }
  })

  test('the four heads: title + one meta line + centred action; count lives in the meta', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedPageHead(page)

    for (const section of SECTIONS) {
      await openApp(page, `/pets/${BELLA.id}/${section.path}`)
      await expect(page.getByTestId(section.ready)).toBeVisible()
      await settle(page)
      const m = await measureSection(page, section.ready)

      expect(m.title.text, `${section.name}: h1 text`).toBe(section.title)
      expect(m.title.h1Count, `${section.name}: one h1`).toBe(1)
      expect(m.title.inBand, `${section.name}: no h1 in the band`).toBe(false)
      expect(m.title.srOnly, `${section.name}: visible h1`).toBe(false)
      expect(m.title.fontSize, `${section.name}: h1 size`).toBe('24px')
      expect(m.title.lineHeight, `${section.name}: h1 line-height`).toBe('30px')
      expect(m.title.fontWeight, `${section.name}: h1 weight`).toBe('600')

      // The meta states scope + amount only, on one 13/18 line.
      await expect(page.getByTestId('page-meta')).toHaveText(META_TEXT[section.name] ?? '')
      expect(m.meta.fontSize, `${section.name}: meta size`).toBe('13px')
      expect(m.meta.lines, `${section.name}: meta is one line`).toBe(1)
      await expect(page.getByTestId('page-meta')).not.toContainText('Bella')
      await expect(page.getByTestId('page-meta')).not.toContainText(section.title)
      expect(m.countInMeta, `${section.name}: count sits in the meta`).toBe(true)
      expect(
        await page.getByTestId('page-meta').getByTestId(section.count).count(),
        `${section.name}: the count node is the meta's`,
      ).toBe(1)

      // Head top = 24 px below the band; head block and action share one centre.
      expect(m.head.box, `${section.name}: head rendered`).not.toBeNull()
      expect(
        (m.head.box?.top ?? 0) - (m.bandBottom ?? 0),
        `${section.name}: head 24 px below the band`,
      ).toBeCloseTo(24, 0)
      expect(Math.abs((m.action.centerY ?? 0) - (m.headCenterY ?? 0))).toBeLessThanOrEqual(1)

      // Mockup spacing (plan 09 revised): title → meta 8 px, head → first
      // secondary block 24 px. Journal's first block is the quick-log row; its
      // filter toolbar follows it (reported separately).
      expect(
        Math.abs((m.meta.box?.top ?? 0) - (m.title.box?.bottom ?? 0) - 8),
        `${section.name}: title → meta gap is 8 px (mockup)`,
      ).toBeLessThanOrEqual(2)
      const firstSecondaryTop =
        section.name === 'journal' ? (m.quickLogTop ?? 0) : (m.secondary?.top ?? 0)
      expect(
        Math.abs(firstSecondaryTop - (m.head.box?.bottom ?? 0) - 24),
        `${section.name}: head → secondary gap is 24 px (mockup)`,
      ).toBeLessThanOrEqual(2)

      // Secondary row back on the 24 px gutter and never under the action.
      expect(m.secondary, `${section.name}: secondary row`).not.toBeNull()
      expect(
        Math.abs((m.secondary?.left ?? 0) - (m.contentLeft ?? 0)),
        `${section.name}: secondary row in the 24 px gutter`,
      ).toBeLessThanOrEqual(1)

      // Action right edge = the page's content right edge; the table card shares
      // it on the three table pages (Journal's feed is a middle grid column at
      // 1440, so the full-width secondary row is the right reference there).
      const rightReference = section.name === 'journal' ? m.secondary?.right : m.table.right
      expect(
        Math.abs((m.action.box?.right ?? 0) - (rightReference ?? 0)),
        `${section.name}: action right edge = content right edge`,
      ).toBeLessThanOrEqual(1)
      const target = TABLE_TARGET[section.name]
      if (target === null || target === undefined) {
        // Records/Journal: the block below the secondary row keeps the section
        // gap (24 px table / 16 px feed) — measured, not forced to 254/236.
        const gap = section.name === 'journal' ? 16 : 24
        expect(
          (m.table.top ?? 0) - (m.secondary?.bottom ?? 0),
          `${section.name}: own spacing below the secondary row`,
        ).toBeCloseTo(gap, 0)
      } else {
        expect(
          Math.abs((m.table.top ?? 999) - target),
          `${section.name}: mockup table top ${target}`,
        ).toBeLessThanOrEqual(2)
      }
      expect(m.documentOverflow, `${section.name}: no document overflow`).toBeLessThanOrEqual(1)
    }
  })

  test('1024: both typographies measured; 24/30 is the larger that still passes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    typeEvidence.length = 0
    await seedPageHead(page)

    for (const section of SECTIONS) {
      await openApp(page, `/pets/${BELLA.id}/${section.path}`)
      await expect(page.getByTestId(section.ready)).toBeVisible()
      await settle(page)

      // The shipped choice first.
      const chosen = await measureSection(page, section.ready)
      expect(chosen.title.fontSize, `${section.name}: chosen size`).toBe('24px')
      expect(chosen.title.lineHeight, `${section.name}: chosen line-height`).toBe('30px')
      expect(chosen.meta.lines, `${section.name}: chosen meta stays on one line @1024`).toBe(1)

      // Then the 20/26 working hypothesis, forced on the same h1 in the same
      // layout so the comparison is like-for-like.
      const fallback = await page.evaluate((tableId) => {
        const query = (selector: string): HTMLElement | null =>
          document.querySelector<HTMLElement>(selector)
        const title = query('[data-testid="page-title"]')
        if (title === null) {
          return null
        }
        const previous = { fontSize: title.style.fontSize, lineHeight: title.style.lineHeight }
        title.style.fontSize = '20px'
        title.style.lineHeight = '26px'
        void title.offsetHeight
        const meta = query('[data-testid="page-meta"]')
        const metaStyle = meta === null ? null : getComputedStyle(meta)
        const metaBox = meta?.getBoundingClientRect() ?? null
        const lineHeight = metaStyle === null ? 0 : Number.parseFloat(metaStyle.lineHeight)
        const tableElement = query(`[data-testid="${tableId}"]`)
        const wrapper = tableElement?.parentElement
        const tableCard =
          wrapper !== null && wrapper !== undefined && wrapper.className.includes('rounded-xl')
            ? wrapper
            : tableElement
        const result = {
          fontSize: '20px',
          lineHeight: '26px',
          metaLines:
            metaBox === null || lineHeight === 0 ? 0 : Math.round(metaBox.height / lineHeight),
          tableTop: tableCard?.getBoundingClientRect().top ?? null,
        }
        title.style.fontSize = previous.fontSize
        title.style.lineHeight = previous.lineHeight
        return result
      }, section.ready)

      expect(fallback, `${section.name}: fallback measured`).not.toBeNull()
      typeEvidence.push({
        section: section.name,
        viewport: '1024x768',
        chosen: {
          fontSize: chosen.title.fontSize,
          lineHeight: chosen.title.lineHeight,
          metaLines: chosen.meta.lines,
          tableTop: chosen.table.top,
        },
        fallback,
        tableTopLimit: tableTopGate(section.name),
        gateApplied: tableTopGate(section.name) !== null,
        chosenIsLarger: true,
        chosenPasses:
          chosen.meta.lines === 1 &&
          (tableTopGate(section.name) === null ||
            (chosen.table.top ?? 999) <= (tableTopGate(section.name) ?? 250)),
      })
      writeFileSync(
        path.join(SHOTS, 't5-page-head-type.json'),
        `${JSON.stringify(
          {
            task: 't5-section-page-head',
            viewport: '1024x768',
            rule: 'choose the larger size that keeps the meta on one line at 1024; mockup spacing puts the table tops at 254/236 with tolerance ≤ 256',
            note:
              'tableTopLimit null / gateApplied false = the 256 px mockup tolerance does not ' +
              'apply to Records (taller search card) or Journal (no table); both sizes are still ' +
              'measured and reported for those two pages against their own geometry.',
            evidence: typeEvidence,
          },
          null,
          2,
        )}\n`,
      )
      // The decision rule: 24/30 is larger and passes, so it wins.
      expect(chosen.meta.lines, `${section.name}: 24/30 one-line meta`).toBe(1)
      const gate = tableTopGate(section.name)
      if (gate !== null) {
        expect(
          chosen.table.top ?? 999,
          `${section.name}: 24/30 table top ≤ ${gate}`,
        ).toBeLessThanOrEqual(gate)
      }
      expect(fallback?.metaLines, `${section.name}: 20/26 one-line meta`).toBe(1)
    }
  })

  test('/pets and /profile keep the meta-only toolbar (not restyled)', async ({ page }) => {
    await seedHousehold(page, { pets: [BELLA, MISO] })

    await openApp(page, '/pets')
    await expect(page.getByTestId('pets-table')).toBeVisible()
    await expect(page.getByTestId('page-toolbar')).toBeVisible()
    await expect(page.getByTestId('page-head')).toHaveCount(0)
    await expect(page.getByTestId('page-title')).toHaveText('All pets')
    await expect(page.getByTestId('page-meta')).toBeVisible()

    await openApp(page, '/profile')
    await expect(page.getByTestId('page-toolbar')).toBeVisible()
    await expect(page.getByTestId('page-head')).toHaveCount(0)
    await expect(page.getByTestId('page-title')).toHaveText('Profile')
    await expect(page.getByTestId('page-toolbar')).toContainText(
      'Owner, preferences and the household data in this browser.',
    )
  })

  test('the Appointments 1024 table clip is preserved, not masked', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await seedPageHead(page)
    await openApp(page, `/pets/${BELLA.id}/appointments`)
    await expect(page.getByTestId('appointments-table')).toBeVisible()

    const clip = await page.evaluate(() => {
      const table = document.querySelector<HTMLElement>('[data-testid="appointments-table"]')
      const scroller =
        table?.closest<HTMLElement>('[data-slot="table-container"]') ?? table?.parentElement ?? null
      return {
        scrollWidth: scroller?.scrollWidth ?? 0,
        clientWidth: scroller?.clientWidth ?? 0,
        overflowX: scroller === null ? null : getComputedStyle(scroller).overflowX,
        documentOverflow:
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
    // Pre-existing backlog (770.4 in 726): the table still scrolls inside its
    // card instead of being clipped away or "fixed" by shortening content.
    expect(clip.overflowX, 'the table keeps its own horizontal scroller').not.toBe('hidden')
    expect(clip.scrollWidth - clip.clientWidth, 'the inherited 1024 clip remains').toBeGreaterThan(
      40,
    )
    expect(clip.documentOverflow, 'the page itself never scrolls sideways').toBeLessThanOrEqual(1)
  })

  test('frozen band: same fixture, same geometry apart from the t13 badges', async ({ page }) => {
    // The t24 baseline (docs/build/evidence/verify-t24-light.json → petSection)
    // was captured from the shipped build at /pets/demo-pet-bella/vaccinations.
    // Reproduce that exact state and pin the band's facts. Two owner-approved
    // changes sit on top of t24: the band's sr-only h1 moved to the route (no
    // geometry change) and t13/plan 10 made both badges scope-adaptive and added
    // a scheduled-upcoming-visits badge, which widens the nav row by 16 px on
    // this pet route (last link 1042.6875 → 1058.6875; actions and nav box
    // unchanged).
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.getByTestId('first-run')).toBeVisible({ timeout: 20_000 })
    await page.getByTestId('first-run-sample').click()
    await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
    await openApp(page, '/pets/demo-pet-bella/vaccinations')
    // The two nav badges are a lazy Suspense island (D8): they mount after the
    // first paint, so measuring the row before they land reads the badge-less
    // width (1026.6875 instead of the pinned 1058.6875, i.e. exactly the two
    // badges) and makes this test flaky. Wait for both numbers, then measure.
    await expect(page.getByTestId('nav-badge-vaccinations')).toHaveAttribute('data-count', '1')
    await expect(page.getByTestId('nav-badge-appointments')).toHaveAttribute('data-count', '1')

    const band = await page.evaluate(() => {
      const query = (selector: string): HTMLElement | null =>
        document.querySelector<HTMLElement>(selector)
      const nav = query('[data-testid="topnav"]')
      const header = query('[data-testid="app-header"]')
      const main = query('[data-testid="app-scroll"]')
      const overline = query('[data-testid="page-section"]')
      const navRight = nav?.getBoundingClientRect().right ?? 0
      const links = [...(nav?.querySelectorAll<HTMLAnchorElement>('a') ?? [])].map((link) => {
        const style = getComputedStyle(link)
        const hasDot = [...link.querySelectorAll('span')].some((span) =>
          span.classList.contains('bg-primary'),
        )
        return {
          testId: link.getAttribute('data-testid'),
          label: (link.querySelector('span.truncate')?.textContent ?? '').trim(),
          href: link.getAttribute('href'),
          ariaCurrent: link.getAttribute('aria-current'),
          weight: style.fontWeight,
          fontSize: style.fontSize,
          hasDot,
          clipped: link.getBoundingClientRect().right > navRight + 0.5,
        }
      })
      const householdLink = overline?.querySelector('a') ?? null
      return {
        headerHeight: header?.getBoundingClientRect().height ?? null,
        overlineText: (overline?.textContent ?? '').replaceAll(/\s+/gu, ''),
        householdHref: householdLink?.getAttribute('href') ?? null,
        householdLabel: householdLink?.getAttribute('aria-label') ?? null,
        householdFontSize: householdLink === null ? null : getComputedStyle(householdLink).fontSize,
        navClientWidth: nav?.clientWidth ?? null,
        navScrollWidth: nav?.scrollWidth ?? null,
        lastLinkRight:
          nav === null || nav.querySelectorAll('a').length === 0
            ? null
            : nav
                .querySelectorAll('a')
                [nav.querySelectorAll('a').length - 1]!.getBoundingClientRect().right,
        links: links.map(({ clipped: _clipped, ...rest }) => rest),
        clipped: links.filter((link) => link.clipped).map((link) => link.testId),
        actionsLeft: query('[data-testid="band-actions"]')?.getBoundingClientRect().left ?? null,
        marks: {
          petlogMark: document.querySelectorAll('[data-testid="petlog-mark"]').length,
          bandBrand: document.querySelectorAll('[data-testid="band-brand"]').length,
        },
        headerHeadingCount: header?.querySelectorAll('h1,h2,h3,h4,h5,h6').length ?? 0,
        h1Count: document.querySelectorAll('h1').length,
        badgeCount: query('[data-testid="nav-badge-vaccinations"]')?.dataset.count ?? null,
        badgeVaccinationsTitle:
          query('[data-testid="nav-badge-vaccinations"]')?.getAttribute('title') ?? null,
        badgeAppointmentsCount:
          query('[data-testid="nav-badge-appointments"]')?.dataset.count ?? null,
        badgeAppointmentsTitle:
          query('[data-testid="nav-badge-appointments"]')?.getAttribute('title') ?? null,
        documentOverflow:
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
        headerOverflow: header === null ? null : header.scrollWidth - header.clientWidth,
        mainOverflow: main === null ? null : main.scrollWidth - main.clientWidth,
      }
    })

    expect(band.headerHeight, 'band height is the frozen 76 px').toBe(76)
    expect(band.overlineText, 'breadcrumb unchanged').toBe('Household›Bella')
    expect(band.householdHref).toBe('/')
    expect(band.householdLabel).toBe('Household home')
    expect(band.householdFontSize, 'breadcrumb overline size').toBe('11px')
    // The five-link row and the right cluster keep the t24 geometry, except the
    // owner-approved t13 badge that adds 16 px before the last link.
    expect(band.links.map((link) => link.testId)).toEqual([
      'topnav-home',
      'topnav-appointments',
      'topnav-vaccinations',
      'topnav-records',
      'topnav-journal',
    ])
    expect(band.links.map((link) => link.label)).toEqual([
      'Overview',
      'Appointments',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    expect(band.links.find((link) => link.ariaCurrent === 'page')?.testId).toBe(
      'topnav-vaccinations',
    )
    expect(band.links.filter((link) => link.ariaCurrent === 'page')).toHaveLength(1)
    expect(band.navClientWidth).toBe(712)
    expect(band.navScrollWidth).toBe(712)
    expect(
      band.lastLinkRight ?? 0,
      'last nav link right edge: t24 1042.6875 + the 16 px t13 appointments badge',
    ).toBeCloseTo(1058.6875, 1)
    expect(band.clipped).toEqual([])
    expect(band.actionsLeft ?? 0).toBeCloseTo(1243.875, 1)
    expect(band.marks).toEqual({ petlogMark: 1, bandBrand: 0 })
    // The single intentional band change: no heading in the band any more.
    expect(band.headerHeadingCount, 'band renders no heading').toBe(0)
    expect(band.h1Count, 'the route still owns exactly one h1').toBe(1)
    // Plan 10: both badges are scoped to the pet on this route. t24 captured a
    // household-scope Vaccinations badge of 5; Bella alone has one overdue dose
    // and one scheduled upcoming visit.
    expect(band.badgeCount, 'Vaccinations badge scoped to Bella').toBe('1')
    expect(band.badgeVaccinationsTitle).toBe('Bella · 1 overdue · 0 due soon')
    expect(band.badgeAppointmentsCount, 'new Appointments badge scoped to Bella').toBe('1')
    expect(band.badgeAppointmentsTitle).toBe('Bella · 1 scheduled visit')
    expect(band.documentOverflow).toBeLessThanOrEqual(1)
    expect(band.headerOverflow).toBeLessThanOrEqual(1)
    expect(band.mainOverflow).toBeLessThanOrEqual(1)
  })

  test('delivers the 12 section frames and the measured head geometry', async ({ page }) => {
    frames.length = 0
    await seedPageHead(page)

    const states = [
      { width: 1440, height: 900, theme: 'light' as const },
      { width: 1440, height: 900, theme: 'dark' as const },
      { width: 1024, height: 768, theme: 'light' as const },
    ]

    for (const state of states) {
      await page.setViewportSize({ width: state.width, height: state.height })
      await page.emulateMedia({ colorScheme: state.theme })
      for (const section of SECTIONS) {
        await openApp(page, `/pets/${BELLA.id}/${section.path}`)
        await expect(page.getByTestId(section.ready)).toBeVisible()
        await expect(page.getByTestId('page-head')).toBeVisible()
        const themeClass = await page.evaluate(() =>
          document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        )
        expect(themeClass, `${state.theme}: theme applied`).toBe(state.theme)
        await page.waitForTimeout(250)
        const file = `t5-page-head-${state.width}-${state.theme}-${section.name}.png`
        await page.screenshot({
          path: path.join(SHOTS, file),
          animations: 'disabled',
        })
        frames.push({
          file,
          state: `${state.width}-${state.theme}`,
          section: section.name,
          viewport: { width: state.width, height: state.height },
          theme: state.theme,
          measurement: await measureSection(page, section.ready),
        })
      }
    }

    const payload = {
      task: 't5-section-page-head',
      plan: 'docs/plan/09-section-page-head.md',
      renderedAt: new Date().toISOString(),
      baseURL: 'vite preview of the production build (pnpm build)',
      chosenType: { fontSize: '24px', lineHeight: '30px', fontWeight: '600' },
      spacing: frames.map((frame) => {
        const mm = frame.measurement
        const firstSecondaryTop =
          frame.section === 'journal' ? mm.quickLogTop : (mm.secondary?.top ?? null)
        return {
          state: frame.state,
          section: frame.section,
          headTop: mm.head.box?.top ?? null,
          headBottom: mm.head.box?.bottom ?? null,
          titleBottom: mm.title.box?.bottom ?? null,
          metaTop: mm.meta.box?.top ?? null,
          titleToMeta:
            mm.meta.box === null || mm.title.box === null
              ? null
              : Math.round((mm.meta.box.top - mm.title.box.bottom) * 10) / 10,
          headToSecondary:
            firstSecondaryTop === null || mm.head.box === null
              ? null
              : Math.round((firstSecondaryTop - mm.head.box.bottom) * 10) / 10,
          secondaryTop: mm.secondary?.top ?? null,
          quickLogTop: mm.quickLogTop,
          tableTop: mm.table.top,
          metaLines: mm.meta.lines,
        }
      }),
      frames,
    }
    writeFileSync(
      path.join(SHOTS, 't5-page-head-measure.json'),
      `${JSON.stringify(payload, null, 2)}\n`,
    )
    // t10 repair evidence: the measured head spacing against the approved
    // mockup (8 px title→meta, 24 px head→secondary, table 254/236).
    writeFileSync(
      path.join(SHOTS, 't10-head-spacing.json'),
      `${JSON.stringify(
        {
          task: 't10-head-spacing',
          plan: 'docs/plan/09-section-page-head.md §Type and metrics (revised)',
          mockup: {
            titleToMeta: 8,
            headToSecondary: 24,
            tableTop: { vaccinations: 254, appointments: 236 },
          },
          spacing: payload.spacing,
        },
        null,
        2,
      )}\n`,
    )
    expect(frames, 'four sections × three states').toHaveLength(12)
    for (const frame of frames) {
      expect(frame.measurement.title.text, `${frame.file}: h1`).toBe(
        SECTIONS.find((section) => section.name === frame.section)?.title,
      )
      expect(frame.measurement.title.h1Count, `${frame.file}: one h1`).toBe(1)
      expect(frame.measurement.meta.lines, `${frame.file}: one meta line`).toBe(1)
      expect(frame.measurement.documentOverflow, `${frame.file}: no overflow`).toBeLessThanOrEqual(
        1,
      )
    }
  })
})
