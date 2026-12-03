import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { localDateISO, minutesAfter, openApp, readStore, todayMorning } from './support/app'
/**
 * M5 · Dashboard overview, sidebar attention counts and the desktop shell
 * extras (06 §2 M5, 05 F1/F2/F4). Counts must come from the same R1/R4 rules as
 * the lists, each counter drills into the filtered view, the sidebar badges
 * split overdue/due-soon and hide zeros, the recent-journal cap follows the
 * breakpoint table, and no service worker is registered.
 */
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

test.beforeEach(async ({ page }) => {
  // Only the Date constructor is pinned; IndexedDB keeps real timers.
  await page.clock.setFixedTime(NOW)
})

const NOW = todayMorning()

const BELLA: SeedPet = { id: 'e2e-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO: SeedPet = { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }
const COCO: SeedPet = { id: 'e2e-pet-coco', name: 'Coco', species: 'Dog', weightKg: 8.1 }

const dueData = {
  pets: [BELLA, MISO, COCO],
  vaccinations: [
    {
      id: 'e2e-dose-rabies',
      petId: BELLA.id,
      vaccineName: 'Rabies',
      vaccineTypeId: 'vaccine-rabies',
      vaccinationDate: localDateISO(-400),
      nextDueDate: localDateISO(-35),
    },
    {
      id: 'e2e-dose-felv',
      petId: MISO.id,
      vaccineName: 'FeLV',
      vaccineTypeId: 'vaccine-felv',
      vaccinationDate: localDateISO(-355),
      nextDueDate: localDateISO(10),
    },
  ],
  appointments: [
    {
      id: 'e2e-visit-today',
      petId: BELLA.id,
      scheduledAt: minutesAfter(NOW, 120).toISOString(),
      clinicName: 'Paws & Claws',
      purpose: 'Today check',
    },
  ],
  journal: [1, 2, 3, 4, 5, 6].map((index) => ({
    id: `e2e-journal-${index}`,
    petId: BELLA.id,
    kind: 'walk' as const,
    occurredAt: minutesAfter(NOW, -index * 60).toISOString(),
    note: `Journal row ${index}`,
  })),
}

/** Plan 11 fixture: six upcoming visits, two attention doses, six journal rows. */
const homeData = {
  pets: [BELLA, MISO],
  vaccinations: [
    {
      id: 't17-dose-overdue',
      petId: BELLA.id,
      vaccineName: 'Rabies',
      vaccineTypeId: 'vaccine-rabies',
      vaccinationDate: localDateISO(-400),
      nextDueDate: localDateISO(-35),
    },
    {
      id: 't17-dose-soon',
      petId: MISO.id,
      vaccineName: 'FeLV',
      vaccineTypeId: 'vaccine-felv',
      vaccinationDate: localDateISO(-355),
      nextDueDate: localDateISO(10),
    },
  ],
  appointments: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t17-visit-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    scheduledAt: minutesAfter(todayMorning(), (index + 1) * 24 * 60).toISOString(),
    clinicName: 'Paws & Claws',
    purpose: `Home visit ${index + 1}`,
  })),
  journal: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t17-journal-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    kind: 'walk' as const,
    occurredAt: minutesAfter(todayMorning(), -index * 60).toISOString(),
    note: `Home journal ${index}`,
  })),
}

test('counters match the rules and each one drills into its filtered view', async ({ page }) => {
  await seedHousehold(page, dueData)
  await openApp(page, '/')

  await expect(page.getByTestId('dashboard-counters')).toBeVisible()
  await expect(page.getByTestId('counter-pets')).toContainText('3')
  await expect(page.getByTestId('counter-overdue')).toContainText('1')
  await expect(page.getByTestId('counter-due-soon')).toContainText('1')
  await expect(page.getByTestId('counter-visits')).toContainText('1')
  await expect(page.getByTestId('attention-rail')).toContainText('Rabies')
  await expect(page.getByTestId('attention-row-e2e-dose-rabies')).toBeVisible()
  await expect(page.getByTestId('attention-row-e2e-dose-felv')).toBeVisible()
  const nextAppointments = page.getByTestId('next-appointments')
  await expect(nextAppointments).toBeVisible()
  await expect(nextAppointments).toContainText('Bella')
  await expect(nextAppointments).toContainText('Scheduled')
  await expect(page.getByTestId('next-visit')).toHaveCount(0)

  // The overdue counter lands on the filtered vaccinations view (R1 status).
  await page.getByTestId('counter-overdue').click()
  await expect(page).toHaveURL(/\/vaccinations\?status=overdue/)
  await expect(page.getByTestId('vaccinations-table')).toContainText('Rabies')
  await expect(page.getByTestId('vaccinations-table')).not.toContainText('FeLV')
})

test('a Home attention row opens the pet-scoped vaccinations path', async ({ page }) => {
  await seedHousehold(page, dueData)
  await openApp(page, '/')

  await page.getByTestId('attention-row-e2e-dose-rabies').click()
  await expect(page).toHaveURL(/\/pets\/e2e-pet-bella\/vaccinations\?status=overdue$/)
  // Plan 09: the scoped section page is titled by its section; the breadcrumb
  // is what carries the pet.
  await expect(page.getByTestId('page-title')).toHaveText('Vaccinations')
  await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
  // Plan 08 (clarified): on a pet path the current section stays in the nav and
  // carries aria-current; the overline is the household breadcrumb.
  await expect(page.getByTestId('page-title')).not.toHaveAttribute('aria-current', 'page')
  await expect(page.getByTestId('topnav-vaccinations')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByTestId('page-section')).toContainText('Household')
  await expect(page.getByTestId('page-section')).toContainText('Bella')
  await expect(page.getByTestId('vaccinations-table')).toContainText('Rabies')
})

test('sidebar badges split overdue/due-soon and hide zero counts', async ({ page }) => {
  await seedHousehold(page, dueData)
  await openApp(page, '/')

  const vaccinationsBadge = page.getByTestId('nav-badge-vaccinations')
  await expect(vaccinationsBadge).toBeVisible()
  await expect(vaccinationsBadge).toHaveAttribute('data-count', '2')
  // Plan 10: badge copy names the scope.
  await expect(vaccinationsBadge).toHaveAttribute('title', 'Household · 1 overdue · 1 due soon')

  const appointmentsBadge = page.getByTestId('nav-badge-appointments')
  await expect(appointmentsBadge).toHaveAttribute('data-count', '1')
  // t13: the appointments badge counts scheduled upcoming visits, not just today's.
  await expect(appointmentsBadge).toHaveAttribute('title', /1 scheduled visit/)
})

test('sidebar badges hide when nothing needs attention', async ({ page }) => {
  await seedHousehold(page, { pets: [COCO] })
  await openApp(page, '/')

  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveCount(0)
  await expect(page.getByTestId('nav-badge-appointments')).toHaveCount(0)
})

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS, { recursive: true })

test('Home keeps Next appointments + attention at 1024 and drops the secondary cards', async ({
  page,
}) => {
  await seedHousehold(page, dueData)
  await openApp(page, '/')

  const visibleRows = async (): Promise<number> => {
    const rows = page.locator('[data-testid^="recent-journal-row-"]')
    const total = await rows.count()
    let visible = 0
    for (let index = 0; index < total; index += 1) {
      if (await rows.nth(index).isVisible()) {
        visible += 1
      }
    }
    return visible
  }

  // 1440 / 1280: both content rows; the journal cap follows 03 §3.
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByTestId('next-appointments')).toBeVisible()
  await expect(page.getByTestId('home-calendar')).toBeVisible()
  await expect(page.getByTestId('recent-journal')).toBeVisible()
  expect(await visibleRows()).toBe(6)

  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.getByTestId('home-calendar')).toBeVisible()
  expect(await visibleRows()).toBe(5)

  // 1024: plan 11/12 keeps the two decision cards (Next appointments, Needs
  // attention); the calendar and Recent journal are CSS-hidden, not removed.
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.getByTestId('next-appointments')).toBeVisible()
  await expect(page.getByTestId('attention-rail')).toBeVisible()
  await expect(page.getByTestId('home-calendar')).toBeHidden()
  await expect(page.getByTestId('recent-journal')).toBeHidden()
  await expect(page.getByTestId('next-visit')).toHaveCount(0)
  await expect(page.getByTestId('due-forecast')).toHaveCount(0)
  expect(await visibleRows()).toBe(0)

  await page.setViewportSize({ width: 900, height: 800 })
  await expect(page.getByTestId('next-appointments')).toBeVisible()
  await expect(page.getByTestId('attention-rail')).toBeVisible()
  await expect(page.getByTestId('home-calendar')).toBeHidden()
})

test('Home composition: next appointments + calendar, then attention + journal', async ({
  page,
}) => {
  await seedHousehold(page, homeData)
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, '/')
  await expect(page.getByTestId('next-appointments')).toBeVisible()
  await expect(page.getByTestId('home-calendar')).toBeVisible()
  // The calendar is its own lazy chunk (shared with the Appointments route).
  await expect(page.getByTestId('home-calendar').getByTestId('appointments-calendar')).toBeVisible()
  await expect(page.getByTestId('recent-journal')).toBeVisible()
  await page.waitForTimeout(300)

  // Plan 12: the calendar marks the current month's scheduled-visit days.
  const monthPrefix = localDateISO(0).slice(0, 7)
  const expectedMarkedDays = [
    ...new Set(
      [1, 2, 3, 4, 5, 6]
        .map((offset) => localDateISO(offset))
        .filter((day) => day.startsWith(monthPrefix)),
    ),
  ]

  const facts = await page.evaluate(() => {
    const box = (selector: string): DOMRect | null => {
      const element = document.querySelector<HTMLElement>(selector)
      return element?.getBoundingClientRect() ?? null
    }
    const card = document.querySelector<HTMLElement>('[data-testid="next-appointments"]')
    const rows = [
      ...(card?.querySelectorAll<HTMLElement>('[data-testid^="next-appointment-"]') ?? []),
    ]
    const calendarCard = document.querySelector<HTMLElement>('[data-testid="home-calendar"]')
    const calendar = calendarCard?.querySelector<HTMLElement>(
      '[data-testid="appointments-calendar"]',
    )
    const dots = [
      ...(calendarCard?.querySelectorAll<HTMLElement>('[class*="after:bg-primary"]') ?? []),
    ]
    return {
      row1: box('[data-testid="dashboard-appointments-row"]'),
      row2: box('[data-testid="dashboard-cards"]'),
      appointments: box('[data-testid="next-appointments"]'),
      calendarCard: box('[data-testid="home-calendar"]'),
      attention: box('[data-testid="attention-rail"]'),
      journal: box('[data-testid="recent-journal"]'),
      rowCount: rows.length,
      countChip:
        card?.querySelector('[data-testid="dashboard-next-appointments-count"]')?.textContent ??
        null,
      firstRow: rows[0]?.textContent ?? '',
      statusChips: card?.querySelectorAll('[data-testid^="appointment-status-"]').length ?? 0,
      cardText: card?.textContent ?? '',
      allAppointmentsHref:
        card?.querySelector('a[href="/appointments"]')?.getAttribute('href') ?? null,
      calendarMonth: calendar?.getAttribute('data-month') ?? null,
      calendarCount:
        calendarCard?.querySelector('[data-testid="dashboard-calendar-count"]')?.textContent ??
        null,
      caption:
        calendarCard?.querySelector('[data-testid="home-calendar-caption"]')?.textContent ?? null,
      dots: dots.length,
      dotDays: dots.map((dot) => dot.textContent?.trim() ?? ''),
      calendarFooter: calendar?.querySelector('.rdp-footer')?.textContent ?? null,
      chartCount: document.querySelectorAll('[data-testid="dashboard-overview"] svg[role="img"]')
        .length,
      loggingCount: document.querySelectorAll('[data-testid="logging-rhythm"]').length,
      forecast: document.querySelectorAll('[data-testid="due-forecast"]').length,
      nextVisit: document.querySelectorAll('[data-testid="next-visit"]').length,
    }
  })

  // Row 1 is pinned at 280 px for both cards with one shared bottom; row 2 is
  // natural and the journal fills its grid cell.
  expect(Math.abs((facts.appointments?.height ?? 0) - 280)).toBeLessThanOrEqual(1)
  expect(Math.abs((facts.calendarCard?.height ?? 0) - 280)).toBeLessThanOrEqual(1)
  expect(
    Math.abs((facts.appointments?.bottom ?? 0) - (facts.calendarCard?.bottom ?? 0)),
  ).toBeLessThanOrEqual(1)
  expect(facts.row1?.height).toBeCloseTo(280, 0)
  expect(Math.abs((facts.journal?.height ?? 0) - (facts.row2?.height ?? 0))).toBeLessThanOrEqual(1)

  // Next appointments: four of six rows, trimmed columns, count chip, link.
  expect(facts.rowCount).toBe(4)
  expect(facts.countChip).toBe('6')
  expect(facts.firstRow).toContain('Bella')
  expect(facts.statusChips, 'each row carries the app status badge').toBe(4)
  expect(facts.allAppointmentsHref).toBe('/appointments')
  expect(facts.cardText).not.toContain('Paws & Claws')
  expect(facts.cardText).not.toContain('Home visit')

  // The calendar card: shared component, visible-month dots, count chip, and
  // the one-line habit caption (no chart, no axes).
  expect(facts.calendarMonth).toBe(`${monthPrefix}-01`)
  expect(facts.dots, 'every current-month visit day is marked').toBe(expectedMarkedDays.length)
  expect(facts.calendarCount).toBe(String(expectedMarkedDays.length))
  expect(facts.caption).toBe('6 entries · 6 this week')
  expect(facts.calendarFooter).toBeNull()
  expect(facts.chartCount, 'no chart remains on Home').toBe(0)
  expect(facts.loggingCount, 'the logging card is gone').toBe(0)
  expect(facts.forecast, 'the due forecast is gone').toBe(0)
  expect(facts.nextVisit, 'the Next visit card is gone').toBe(0)

  await page.screenshot({
    path: path.join(SHOTS, 't20-home-1440-light.png'),
    animations: 'disabled',
  })
  await page.getByTestId('home-calendar').screenshot({
    path: path.join(SHOTS, 't20-home-calendar-closeup-1440.png'),
    animations: 'disabled',
  })

  // Dark frame of the same composition.
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(200)
  await page.screenshot({
    path: path.join(SHOTS, 't20-home-1440-dark.png'),
    animations: 'disabled',
  })
  await page.emulateMedia({ colorScheme: 'light' })

  // A marked day deep-links into the Appointments page's own `?day=` state.
  const marked = page.locator('[data-testid="home-calendar"] [class*="after:bg-primary"]').first()
  const markedDayNumber = (await marked.textContent())?.trim() ?? ''
  const markedDay = `${monthPrefix}-${String(Number(markedDayNumber)).padStart(2, '0')}`
  await marked.locator('button').click()
  await expect(page).toHaveURL(new RegExp(`/appointments\\?day=${markedDay}$`))
  await expect(page.getByTestId('page-title')).toHaveText('Appointments')
  await expect(page.getByTestId('appointments-day-chip')).toContainText(markedDayNumber)
  const filteredRows = page.locator('[data-testid^="appointment-row-"]')
  expect(await filteredRows.count()).toBeGreaterThanOrEqual(1)
  await page.screenshot({
    path: path.join(SHOTS, 't20-home-appointments-after-click-1440.png'),
    animations: 'disabled',
  })

  // Back returns Home unchanged (same rows, same month, same caption).
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByTestId('next-appointments')).toBeVisible()
  await expect(page.getByTestId('home-calendar')).toBeVisible()
  await expect(page.getByTestId('home-calendar-caption')).toHaveText('6 entries · 6 this week')
  await expect(
    page.getByTestId('home-calendar').getByTestId('appointments-calendar'),
  ).toHaveAttribute('data-month', `${monthPrefix}-01`)

  // An unmarked day also navigates, with the same convention; the Appointments
  // page shows its filtered-empty state for that day.
  const unmarked = page
    .locator('[data-testid="home-calendar"] td:not([class*="after:bg-primary"]) button')
    .first()
  const unmarkedDayNumber = (await unmarked.textContent())?.trim() ?? ''
  const unmarkedDay = `${monthPrefix}-${String(Number(unmarkedDayNumber)).padStart(2, '0')}`
  await unmarked.click()
  await expect(page).toHaveURL(new RegExp(`/appointments\\?day=${unmarkedDay}$`))
  await expect(page.getByTestId('appointments-filter-empty')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByTestId('home-calendar')).toBeVisible()

  // 1280 keeps the same pinned 280 px row for both cards.
  await page.setViewportSize({ width: 1280, height: 800 })
  const narrowRow = await page.evaluate(() => {
    const height = (selector: string): number =>
      document.querySelector<HTMLElement>(selector)?.getBoundingClientRect().height ?? 0
    const top = (selector: string): number =>
      document.querySelector<HTMLElement>(selector)?.getBoundingClientRect().top ?? 0
    const bottom = (selector: string): number =>
      document.querySelector<HTMLElement>(selector)?.getBoundingClientRect().bottom ?? 0
    return {
      appointments: height('[data-testid="next-appointments"]'),
      calendar: height('[data-testid="home-calendar"]'),
      topDelta: top('[data-testid="next-appointments"]') - top('[data-testid="home-calendar"]'),
      bottomDelta:
        bottom('[data-testid="next-appointments"]') - bottom('[data-testid="home-calendar"]'),
    }
  })
  expect(Math.abs(narrowRow.appointments - 280)).toBeLessThanOrEqual(1)
  expect(Math.abs(narrowRow.calendar - 280)).toBeLessThanOrEqual(1)
  expect(Math.abs(narrowRow.topDelta)).toBeLessThanOrEqual(1)
  expect(Math.abs(narrowRow.bottomDelta)).toBeLessThanOrEqual(1)

  // 1024: Next appointments + Needs attention stay; the calendar hides with the
  // other secondary cards.
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.getByTestId('next-appointments')).toBeVisible()
  await expect(page.getByTestId('home-calendar')).toBeHidden()
  await expect(page.getByTestId('recent-journal')).toBeHidden()
  await page.waitForTimeout(200)
  await page.screenshot({
    path: path.join(SHOTS, 't20-home-1024-light.png'),
    animations: 'disabled',
  })

  writeFileSync(
    path.join(SHOTS, 't20-home-calendar-measure.json'),
    `${JSON.stringify(
      {
        task: 't20-home-calendar',
        rule: "Plan 12: row 1 Next appointments + Calendar pinned to 280 px; the shared AppointmentCalendar marks the visible month's scheduled-visit days; the logging habit is one caption line; no chart on Home.",
        renderedAt: new Date().toISOString(),
        viewport: 1440,
        row1Height: facts.row1?.height ?? null,
        appointmentsHeight: facts.appointments?.height ?? null,
        calendarHeight: facts.calendarCard?.height ?? null,
        calendarMonth: facts.calendarMonth,
        markedDays: facts.dots,
        expectedMarkedDays,
        calendarCountChip: facts.calendarCount,
        caption: facts.caption,
        dotDays: facts.dotDays,
        row2Height: facts.row2?.height ?? null,
        attentionHeight: facts.attention?.height ?? null,
        journalHeight: facts.journal?.height ?? null,
        charts: facts.chartCount,
        loggingCards: facts.loggingCount,
        row1Height1280: narrowRow,
        markedDeepLink: `/appointments?day=${markedDay}`,
        backUrl: '/',
      },
      null,
      2,
    )}\n`,
  )
})

test('Home empty state: No upcoming visits + Book visit', async ({ page }) => {
  await seedHousehold(page, { pets: [BELLA] })
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, '/')

  const card = page.getByTestId('next-appointments')
  await expect(card).toBeVisible()
  await expect(card.getByTestId('next-appointments-empty')).toContainText('No upcoming visits')
  await expect(card.getByTestId('next-appointments-book')).toHaveAttribute(
    'href',
    '/appointments?new=1',
  )
  await expect(card.getByTestId('dashboard-next-appointments-count')).toHaveCount(0)
  await expect(page.getByTestId('due-forecast')).toHaveCount(0)
  await expect(page.getByTestId('next-visit')).toHaveCount(0)

  await page.screenshot({
    path: path.join(SHOTS, 't17-home-empty-1440.png'),
    animations: 'disabled',
  })
})

test('KPI strip: the number is the hero, one caption grammar, arrows stay (light + dark)', async ({
  page,
}) => {
  await seedHousehold(page, dueData)

  const expected = {
    light: {
      card: 'rgb(255, 255, 255)',
      ink: 'rgb(27, 26, 24)',
      overdue: 'rgb(179, 38, 30)',
      soon: 'rgb(161, 96, 0)',
      accent: 'rgb(14, 107, 95)',
      muted: 'rgb(107, 102, 96)',
    },
    dark: {
      card: 'rgb(29, 34, 39)',
      ink: 'rgb(244, 241, 236)',
      overdue: 'rgb(255, 122, 112)',
      soon: 'rgb(242, 178, 78)',
      accent: 'rgb(87, 199, 182)',
      muted: 'rgb(169, 163, 155)',
    },
  } as const

  const captions = [
    'Pets in the household',
    'Pets with a past-due dose',
    'Pets due within the 30-day window',
    'Visits booked Mon–Sun',
  ] as const
  const ids = ['counter-pets', 'counter-overdue', 'counter-due-soon', 'counter-visits'] as const

  const readStrip = async (): Promise<{
    card: string
    cells: {
      id: string
      caption: string
      valueSize: string
      valueWeight: string
      valueNumeric: string
      valueColor: string
      valueContrast: number
      labelSize: string
      labelWeight: string
      labelTransform: string
      labelContrast: number
      captionContrast: number
      cellTop: number
      cellHeight: number
      overflowX: number
      overflowY: number
      arrowCount: number
      arrowOpacity: string
      arrowClass: string
    }[]
    uniqueTops: number[]
    stripBottom: number
    nextAppointmentsTop: number | null
    viewportHeight: number
  }> =>
    page.evaluate((cellIds) => {
      const strip = document.querySelector('[data-testid="dashboard-counters"]') as HTMLElement
      const card = getComputedStyle(strip).backgroundColor
      const parse = (value: string): [number, number, number] => {
        const parts = value.match(/[\d.]+/g) ?? []
        return [Number(parts[0] ?? 0), Number(parts[1] ?? 0), Number(parts[2] ?? 0)]
      }
      const linear = (channel: number): number => {
        const value = channel / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      }
      const luminance = (rgb: [number, number, number]): number =>
        0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2])
      const contrast = (a: string, b: string): number => {
        const la = luminance(parse(a))
        const lb = luminance(parse(b))
        return Math.round(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)) * 100) / 100
      }
      const cells = cellIds.map((id) => {
        const cell = document.querySelector(`[data-testid="${id}"]`) as HTMLElement
        const value = cell.querySelector(`[data-testid="${id}-value"]`) as HTMLElement
        const label = cell.querySelector(`[data-testid="${id}-label"]`) as HTMLElement
        const caption = cell.querySelector('span.text-caption') as HTMLElement
        const arrow = cell.querySelector('svg') as SVGElement | null
        const valueStyle = getComputedStyle(value)
        const labelStyle = getComputedStyle(label)
        const captionStyle = getComputedStyle(caption)
        const rect = cell.getBoundingClientRect()
        return {
          id,
          caption: caption.textContent ?? '',
          valueSize: valueStyle.fontSize,
          valueWeight: valueStyle.fontWeight,
          valueNumeric: valueStyle.fontVariantNumeric,
          valueColor: valueStyle.color,
          valueContrast: contrast(valueStyle.color, card),
          labelSize: labelStyle.fontSize,
          labelWeight: labelStyle.fontWeight,
          labelTransform: labelStyle.textTransform,
          labelContrast: contrast(labelStyle.color, card),
          captionContrast: contrast(captionStyle.color, card),
          cellTop: Math.round(rect.top),
          cellHeight: Math.round(rect.height),
          overflowX: cell.scrollWidth - cell.clientWidth,
          overflowY: cell.scrollHeight - cell.clientHeight,
          arrowCount: cell.querySelectorAll('svg').length,
          arrowOpacity: arrow === null ? 'missing' : getComputedStyle(arrow).opacity,
          arrowClass: arrow?.getAttribute('class') ?? '',
        }
      })
      const nextAppointments = document.querySelector('[data-testid="next-appointments"]')
      return {
        card,
        cells,
        uniqueTops: [...new Set(cells.map((cell) => cell.cellTop))].sort((a, b) => a - b),
        stripBottom: Math.round(strip.getBoundingClientRect().bottom),
        nextAppointmentsTop:
          nextAppointments === null
            ? null
            : Math.round(nextAppointments.getBoundingClientRect().top),
        viewportHeight: window.innerHeight,
      }
    }, ids)

  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((value) => {
      window.localStorage.setItem('pet-health.theme.v1', value)
    }, theme)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()

    const data = await readStrip()
    expect(data.card).toBe(expected[theme].card)
    expect(data.cells.map((cell) => cell.caption)).toEqual([...captions])
    // One row at 1440; the number (40 px / 700 / tabular) is the loudest thing.
    expect(data.uniqueTops).toHaveLength(1)
    for (const cell of data.cells) {
      expect(cell.valueSize, cell.id).toBe('40px')
      expect(cell.valueWeight, cell.id).toBe('700')
      expect(cell.valueNumeric, cell.id).toContain('tabular-nums')
      expect(cell.labelSize, cell.id).toBe('11px')
      expect(cell.labelWeight, cell.id).toBe('700')
      expect(cell.labelTransform, cell.id).toBe('uppercase')
      expect(cell.valueContrast, cell.id).toBeGreaterThanOrEqual(4.5)
      expect(cell.labelContrast, cell.id).toBeGreaterThanOrEqual(4.5)
      expect(cell.captionContrast, cell.id).toBeGreaterThanOrEqual(4.5)
      // The hover/focus arrow is still in every cell, still hidden at rest.
      expect(cell.arrowCount, cell.id).toBe(1)
      expect(cell.arrowOpacity, cell.id).toBe('0')
      expect(cell.arrowClass, cell.id).toContain('group-hover:opacity-100')
      expect(cell.arrowClass, cell.id).toContain('group-focus-visible:opacity-100')
    }
    expect(data.cells[0]?.valueColor).toBe(expected[theme].ink)
    expect(data.cells[1]?.valueColor).toBe(expected[theme].overdue)
    expect(data.cells[2]?.valueColor).toBe(expected[theme].soon)
    expect(data.cells[3]?.valueColor).toBe(expected[theme].accent)
    // The taller value grew the cell but did not push the forecast away.
    expect(data.cells[0]?.cellHeight).toBeGreaterThan(86)
    expect(data.nextAppointmentsTop).not.toBeNull()
    expect(data.nextAppointmentsTop ?? 0).toBeGreaterThan(data.stripBottom)
    expect(data.nextAppointmentsTop ?? 0).toBeLessThan(data.viewportHeight)
    console.log(
      `[t27] ${theme} cell ${data.cells[0]?.cellHeight}px · value ${data.cells[0]?.valueSize} · contrasts ${data.cells
        .map((cell) => cell.valueContrast)
        .join('/')} value, ${data.cells[0]?.labelContrast} muted`,
    )

    // Hover keeps the arrow cue live (120 ms opacity transition, so poll).
    await page.getByTestId('counter-pets').hover()
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const arrow = document.querySelector(
            '[data-testid="counter-pets"] svg',
          ) as SVGElement | null
          return arrow === null ? 'missing' : getComputedStyle(arrow).opacity
        }),
      )
      .toBe('1')
  }

  // Approved 1024 layout keeps the 2×2 strip (a 4-column cell at 1024 is
  // 182 px − padding, narrower than the unified captions), and neither 1024
  // nor 900 clips or overflows with the larger number.
  for (const width of [1024, 900]) {
    await page.setViewportSize({ width, height: 900 })
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    const data = await readStrip()
    expect(data.uniqueTops, `${width}: two rows`).toHaveLength(2)
    for (const cell of data.cells) {
      expect(cell.overflowX, `${width} ${cell.id} x-overflow`).toBeLessThanOrEqual(1)
      expect(cell.overflowY, `${width} ${cell.id} y-overflow`).toBeLessThanOrEqual(1)
      expect(cell.valueSize, `${width} ${cell.id} value size`).toBe('40px')
    }
  }
})

test('no service worker is registered and the dashboard stays under the DOM budget', async ({
  page,
}) => {
  await seedHousehold(page, dueData)
  await openApp(page, '/')

  const registrations = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) {
      return []
    }
    return (await navigator.serviceWorker.getRegistrations()).map(
      (registration) => registration.scope,
    )
  })
  expect(registrations).toEqual([])
  expect(await page.evaluate(() => document.querySelectorAll('*').length)).toBeLessThanOrEqual(1200)

  // The dashboard reads the same rows the counters describe.
  const doses = await readStore<{ id: string }>(page, 'vaccination')
  expect(doses.map((dose) => dose.id).sort()).toEqual(['e2e-dose-felv', 'e2e-dose-rabies'])
})

test('the header Search button opens the palette; arrows, Enter and Escape work inside it', async ({
  page,
}) => {
  await seedHousehold(page, dueData)
  await openApp(page, '/')

  await page.getByTestId('header-search').click()
  await expect(page.getByTestId('command-palette')).toBeVisible()
  await expect(page.getByTestId('command-input')).toBeFocused()

  // t18: the field is part of the dialog's header band — no focus ring on the
  // input itself (only its bottom hairline separates it); the quiet cue is the
  // search glyph tinting to the accent (the caret stays visible as always).
  const focusCue = await page.evaluate(() => {
    const input = document.querySelector('[data-testid="command-input"]')
    return {
      focused: document.activeElement === input,
      inputShadow: input === null ? null : getComputedStyle(input).boxShadow,
    }
  })
  expect(focusCue.focused).toBe(true)
  expect(focusCue.inputShadow, 'no accent box on the palette input').not.toMatch(/2px/)
  // The glyph tint is a 120 ms colour transition; poll past its first frame so
  // this is a deterministic read of the settled :focus-within colour, not a
  // race with the transition (the flake seen in the t22/t23 full runs).
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const input = document.querySelector('[data-testid="command-input"]')
          const glyph = input?.parentElement?.querySelector('svg')
          const groupLabel = document.querySelector('[data-testid="command-group-navigate"] p')
          const glyphColor =
            glyph === null || glyph === undefined ? null : getComputedStyle(glyph).color
          const mutedColor = groupLabel === null ? null : getComputedStyle(groupLabel).color
          return {
            distinct: glyphColor !== null && mutedColor !== null && glyphColor !== mutedColor,
          }
        }),
      { message: 'search glyph tints to the accent after focus' },
    )
    .toMatchObject({ distinct: true })

  // Search matches the R1/R4 read model, not a second data path.
  await page.getByTestId('command-input').fill('Bella')
  await expect(page.getByTestId('command-group-pets')).toBeVisible()
  await expect(page.getByTestId('command-item-pet:e2e-pet-bella')).toBeVisible()

  // Arrow keys move the active option inside the palette (widget-level keys).
  await page.getByTestId('command-input').fill('a')
  await expect(page.getByTestId('command-input')).toHaveAttribute(
    'aria-activedescendant',
    'command-option-0',
  )
  await page.keyboard.press('ArrowDown')
  await expect(page.getByTestId('command-input')).toHaveAttribute(
    'aria-activedescendant',
    'command-option-1',
  )
  await page.keyboard.press('ArrowUp')
  await expect(page.getByTestId('command-input')).toHaveAttribute(
    'aria-activedescendant',
    'command-option-0',
  )

  await page.getByTestId('command-input').fill('Bella')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('command-palette')).toHaveCount(0)
  await expect(page).toHaveURL(/\/pets\/e2e-pet-bella$/)
  await expect(page.getByTestId('pet-name')).toHaveText('Bella')

  // Escape closes without navigating (dialog-level key, not a global shortcut).
  await openApp(page, '/')
  await page.getByTestId('header-search').click()
  await expect(page.getByTestId('command-palette')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('command-palette')).toHaveCount(0)
  await expect(page).toHaveURL(/\/$/)
})

test('every palette create command opens its dialog', async ({ page }) => {
  await seedHousehold(page, dueData)

  const closeInDialog = async (name: string): Promise<void> => {
    await page.getByRole('dialog').getByRole('button', { name }).click()
  }

  const commands = [
    { item: 'create:pet', path: /\/pets(\?new=1)?$/, ready: 'pet-form', close: 'Cancel' },
    {
      item: 'create:visit',
      path: /\/appointments(\?new=1)?$/,
      ready: 'booking-form',
      close: 'Cancel',
    },
    {
      item: 'create:vaccination',
      path: /\/vaccinations(\?new=1)?$/,
      ready: 'vaccination-form',
      close: 'Cancel',
    },
    { item: 'create:record', path: /\/records(\?new=1)?$/, ready: 'record-form', close: 'Cancel' },
    { item: 'create:journal', path: /\/journal(\?new=1)?$/, ready: 'journal-editor', close: null },
  ] as const

  for (const command of commands) {
    await openApp(page, '/')
    await page.getByTestId('header-search').click()
    await expect(page.getByTestId('command-group-create')).toBeVisible()
    await page.getByTestId(`command-item-${command.item}`).click()
    await expect(page).toHaveURL(command.path)
    await expect(page.getByTestId(command.ready)).toBeVisible()
    if (command.close !== null) {
      await closeInDialog(command.close)
      await expect(page.getByTestId(command.ready)).toHaveCount(0)
    } else {
      // The journal create intent is consumed with a replace; the editor is open.
      await expect(page).toHaveURL(/\/journal$/)
    }
  }
})

test('palette result groups stay within the 8-per-group cap', async ({ page }) => {
  await seedHousehold(page, dueData)
  await openApp(page, '/')

  await page.getByTestId('header-search').click()
  await page.getByTestId('command-input').fill('a')
  await expect(page.getByTestId('command-palette')).toBeVisible()
  const groups = page.locator('[data-testid^="command-group-"]')
  const groupCount = await groups.count()
  expect(groupCount).toBeGreaterThan(0)
  for (let index = 0; index < groupCount; index += 1) {
    const items = groups.nth(index).locator('[data-testid^="command-item-"]')
    expect(await items.count(), `group ${index} exceeds the 8-result cap`).toBeLessThanOrEqual(8)
  }
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('command-palette')).toHaveCount(0)
})
