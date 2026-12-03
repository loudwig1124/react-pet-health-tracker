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
  await expect(page.getByTestId('next-visit')).toBeVisible()
  await expect(page.getByTestId('next-visit-row-e2e-visit-today')).toContainText('Today check')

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
  await expect(page.getByTestId('page-title')).toHaveText('Bella')
  await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
  // Plan 08 (clarified): on a pet path the current section stays in the nav and
  // carries aria-current; the h1 is the pet and the overline is its descriptor.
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
  await expect(vaccinationsBadge).toHaveAttribute('title', '1 overdue · 1 due soon')

  const appointmentsBadge = page.getByTestId('nav-badge-appointments')
  await expect(appointmentsBadge).toHaveAttribute('data-count', '1')
  await expect(appointmentsBadge).toHaveAttribute('title', /1 visit booked today/)
})

test('sidebar badges hide when nothing needs attention', async ({ page }) => {
  await seedHousehold(page, { pets: [COCO] })
  await openApp(page, '/')

  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveCount(0)
  await expect(page.getByTestId('nav-badge-appointments')).toHaveCount(0)
})

test('Home keeps forecast + attention at 1024 and drops the secondary cards', async ({ page }) => {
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

  // 1440 / 1280: the right-hand stack is visible and the rows follow 03 §3.
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByTestId('due-forecast')).toBeVisible()
  await expect(page.getByTestId('logging-rhythm')).toBeVisible()
  await expect(page.getByTestId('recent-journal')).toBeVisible()
  expect(await visibleRows()).toBe(6)

  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.getByTestId('logging-rhythm')).toBeVisible()
  expect(await visibleRows()).toBe(5)

  // 1024: plan 08 P3 / design KPI Trends — the two decision-critical pieces
  // stay, the logging and right-hand cards are CSS-hidden (not removed).
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.getByTestId('due-forecast')).toBeVisible()
  await expect(page.getByTestId('attention-rail')).toBeVisible()
  await expect(page.getByTestId('logging-rhythm')).toBeHidden()
  await expect(page.getByTestId('next-visit')).toBeHidden()
  await expect(page.getByTestId('recent-journal')).toBeHidden()
  expect(await visibleRows()).toBe(0)

  await page.setViewportSize({ width: 900, height: 800 })
  await expect(page.getByTestId('due-forecast')).toBeVisible()
  await expect(page.getByTestId('attention-rail')).toBeVisible()
  await expect(page.getByTestId('logging-rhythm')).toBeHidden()
})

test('forecast bars are solid and the strip labels use the overline treatment (light + dark)', async ({
  page,
}) => {
  // Seven non-zero buckets: overdue + the current month + five forward months.
  await seedHousehold(page, {
    pets: [BELLA],
    vaccinations: [
      {
        id: 't23-dose-overdue',
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccineTypeId: 'vaccine-rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
      {
        id: 't23-dose-current',
        petId: BELLA.id,
        vaccineName: 'FVRCP',
        vaccineTypeId: 'vaccine-fvrcp',
        vaccinationDate: localDateISO(-380),
        nextDueDate: localDateISO(5),
      },
      {
        id: 't23-dose-jan',
        petId: BELLA.id,
        vaccineName: 'Leptospirosis',
        vaccineTypeId: null,
        vaccinationDate: localDateISO(-360),
        nextDueDate: localDateISO(35),
      },
      {
        id: 't23-dose-feb',
        petId: BELLA.id,
        vaccineName: 'Parvovirus',
        vaccineTypeId: null,
        vaccinationDate: localDateISO(-340),
        nextDueDate: localDateISO(65),
      },
      {
        id: 't23-dose-mar',
        petId: BELLA.id,
        vaccineName: 'Bordetella',
        vaccineTypeId: null,
        vaccinationDate: localDateISO(-320),
        nextDueDate: localDateISO(95),
      },
      {
        id: 't23-dose-apr',
        petId: BELLA.id,
        vaccineName: 'Canine influenza',
        vaccineTypeId: null,
        vaccinationDate: localDateISO(-300),
        nextDueDate: localDateISO(125),
      },
      {
        id: 't23-dose-may',
        petId: BELLA.id,
        vaccineName: 'Adenovirus',
        vaccineTypeId: null,
        vaccinationDate: localDateISO(-280),
        nextDueDate: localDateISO(155),
      },
    ],
  })

  const expected = {
    light: {
      muted: 'rgb(107, 102, 96)',
      card: 'rgb(255, 255, 255)',
      overdue: 'rgb(179, 38, 30)',
      soon: 'rgb(161, 96, 0)',
      accent: 'rgb(14, 107, 95)',
    },
    dark: {
      muted: 'rgb(169, 163, 155)',
      card: 'rgb(29, 34, 39)',
      overdue: 'rgb(255, 122, 112)',
      soon: 'rgb(242, 178, 78)',
      accent: 'rgb(87, 199, 182)',
    },
  } as const

  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((value) => {
      window.localStorage.setItem('pet-health.theme.v1', value)
    }, theme)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()
    await expect(page.getByTestId('due-forecast')).toBeVisible()

    const data = await page.evaluate(() => {
      const label = document.querySelector('[data-testid="counter-pets-label"]') as HTMLElement
      const strip = document.querySelector('[data-testid="dashboard-counters"]') as HTMLElement
      const labelStyle = getComputedStyle(label)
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
      const labelRgb = parse(labelStyle.color)
      const backgroundRgb = parse(getComputedStyle(strip).backgroundColor)
      const contrast =
        (Math.max(luminance(labelRgb), luminance(backgroundRgb)) + 0.05) /
        (Math.min(luminance(labelRgb), luminance(backgroundRgb)) + 0.05)

      const bars = [...document.querySelectorAll('[data-testid^="forecast-bar-"]')].map((bar) => {
        const path = bar.querySelector('path')
        return {
          key: bar.getAttribute('data-testid'),
          fill: path?.getAttribute('fill') ?? null,
          fillOpacity: path?.getAttribute('fill-opacity') ?? null,
          computedFill: path === null ? null : getComputedStyle(path).fill,
        }
      })

      return {
        label: {
          fontSize: labelStyle.fontSize,
          fontWeight: labelStyle.fontWeight,
          letterSpacing: labelStyle.letterSpacing,
          textTransform: labelStyle.textTransform,
          color: labelStyle.color,
        },
        background: getComputedStyle(strip).backgroundColor,
        contrast: Math.round(contrast * 100) / 100,
        bars,
        legend: document.querySelector('[data-testid="due-forecast"]')?.textContent ?? '',
      }
    })

    // Overline treatment: 11 px / 700 / 0.14em / uppercase, still muted.
    expect(data.label).toEqual({
      fontSize: '11px',
      fontWeight: '700',
      letterSpacing: '1.54px',
      textTransform: 'uppercase',
      color: expected[theme].muted,
    })
    expect(data.background).toBe(expected[theme].card)
    // AA on the card surface, both themes.
    expect(data.contrast).toBeGreaterThanOrEqual(4.5)
    console.log(
      `[t23] ${theme} strip label ${data.label.color} on ${data.background} = ${data.contrast}:1`,
    )

    // Seven bars, every one solid: status colours + the accent at full strength.
    expect(data.bars).toHaveLength(7)
    expect(data.bars[0]).toMatchObject({
      fill: 'var(--status-overdue)',
      computedFill: expected[theme].overdue,
    })
    expect(data.bars[1]).toMatchObject({
      fill: 'var(--status-due-soon)',
      computedFill: expected[theme].soon,
    })
    for (const bar of data.bars.slice(2)) {
      expect(bar.fill).toBe('var(--brand-accent)')
      expect(bar.computedFill).toBe(expected[theme].accent)
    }
    for (const bar of data.bars) {
      expect(bar.fillOpacity, bar.key ?? 'bar').toBeNull()
    }

    // The legend names every colour it uses.
    expect(data.legend).toContain('overdue')
    expect(data.legend).toContain('due soon')
    expect(data.legend).toContain('months ahead')
  }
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
    forecastTop: number | null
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
      const forecast = document.querySelector('[data-testid="due-forecast"]')
      return {
        card,
        cells,
        uniqueTops: [...new Set(cells.map((cell) => cell.cellTop))].sort((a, b) => a - b),
        stripBottom: Math.round(strip.getBoundingClientRect().bottom),
        forecastTop: forecast === null ? null : Math.round(forecast.getBoundingClientRect().top),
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
    expect(data.forecastTop).not.toBeNull()
    expect(data.forecastTop ?? 0).toBeGreaterThan(data.stripBottom)
    expect(data.forecastTop ?? 0).toBeLessThan(data.viewportHeight)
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
