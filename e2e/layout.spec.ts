import { expectNoHorizontalOverflow, localDateISO, minutesFromNow, openApp } from './support/app'
/**
 * Full-width layout (t14): the header and content span the whole main column —
 * no centred max-width dead margins. Since the nav 02 pivot (t16) the band has no
 * visible title: the bare toggle leads in the 24 px gutter behind a short rule,
 * the scope overline follows (visible ≥1280), then the five text-only links —
 * left-aligned, with the free space on the right before the right cluster. The
 * page's one h1 is sr-only and keeps `page-title`. The single PetLog mark lives
 * in the sidebar brand row (O2/t5). The content keeps the same gutter.
 * Checked at 1440, 1280 and 1024 with zero horizontal overflow.
 */
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const LAYOUT_PET: SeedPet = { id: 'e2e-pet-layout', name: 'Biscuit', weightKg: 12.4 }

const closeTo = (actual: number, expected: number, label: string): void => {
  expect(Math.abs(actual - expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(1)
}

async function measureDashboard(page: Parameters<typeof openApp>[0]) {
  return page.evaluate(() => {
    const box = (element: Element | null | undefined) => {
      if (element === null || element === undefined) {
        return null
      }
      const rect = element.getBoundingClientRect()
      return {
        left: rect.left,
        right: rect.right,
        width: rect.width,
        top: rect.top,
        bottom: rect.bottom,
      }
    }
    const rect = (selector: string) => box(document.querySelector(selector))
    const navLinks = [...document.querySelectorAll('[data-testid^="topnav-"]')]
    const overline = document.querySelector('[data-testid="page-section"]')
    return {
      viewport: window.innerWidth,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      main: rect('[data-testid="app-scroll"]'),
      sidebar: rect('[data-testid="app-sidebar"]'),
      header: rect('[data-testid="app-header"]'),
      topnav: rect('[data-testid="topnav"]'),
      toggle: rect('[data-testid="sidebar-toggle"]'),
      rule: rect('[data-testid="band-rule"]'),
      overline: box(overline),
      overlineDisplay: overline === null ? null : getComputedStyle(overline).display,
      title: rect('[data-testid="page-title"]'),
      titleSrOnly:
        document.querySelector('[data-testid="page-title"]')?.className.includes('sr-only') ??
        false,
      currentLinks: navLinks.filter((link) => link.getAttribute('aria-current') === 'page').length,
      lastLink: box(navLinks[navLinks.length - 1]),
      actions: rect('[data-testid="band-actions"]'),
      content: rect('[data-testid="app-content"]'),
      counters: rect('[data-testid="dashboard-counters"]'),
    }
  })
}

test('full width at 1440/1280/1024: no overflow, band toggle, aligned gutter', async ({ page }) => {
  await seedHousehold(page, { pets: [LAYOUT_PET] })

  for (const width of [1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    await openApp(page, '/')
    await expect(page.getByTestId('dashboard-counters')).toBeVisible()

    const m = await measureDashboard(page)
    expect(m.overflow, `${width}: horizontal overflow`).toBeLessThanOrEqual(1)
    expect(m.main, 'main column').not.toBeNull()
    expect(m.sidebar, 'sidebar').not.toBeNull()
    expect(m.header, 'header').not.toBeNull()
    expect(m.topnav, 'top nav').not.toBeNull()
    expect(m.toggle, 'toggle').not.toBeNull()
    expect(m.rule, 'short rule').not.toBeNull()
    expect(m.overline, 'scope line').not.toBeNull()
    expect(m.title, 'sr-only title').not.toBeNull()
    expect(m.lastLink, 'last nav link').not.toBeNull()
    expect(m.actions, 'right cluster').not.toBeNull()
    expect(m.content, 'content').not.toBeNull()
    expect(m.counters, 'counters').not.toBeNull()
    if (
      m.main === null ||
      m.sidebar === null ||
      m.header === null ||
      m.topnav === null ||
      m.toggle === null ||
      m.rule === null ||
      m.overline === null ||
      m.title === null ||
      m.lastLink === null ||
      m.actions === null ||
      m.content === null ||
      m.counters === null
    ) {
      continue
    }

    // The main column starts exactly at the sidebar edge and runs to the viewport.
    closeTo(m.main.left, m.sidebar.right, `${width}: main left = sidebar right`)
    closeTo(m.main.right, m.viewport, `${width}: main right = viewport`)
    closeTo(m.header.left, m.main.left, `${width}: header starts at the sidebar edge`)
    closeTo(m.header.width, m.main.width, `${width}: header spans the main column`)
    // The contextual band lives at the top of that column and stays clickable.
    expect(m.topnav.left, `${width}: top nav inside the header`).toBeGreaterThanOrEqual(
      m.header.left,
    )
    expect(m.topnav.right, `${width}: top nav inside the header`).toBeLessThanOrEqual(
      m.header.right + 1,
    )

    // nav 02 (t16): the bare toggle leads in the shared gutter, a short 24 px
    // rule separates it from the content, the scope overline follows (≥1280)
    // and then the links. The one h1 is sr-only.
    closeTo(m.toggle.left, m.main.left + 24, `${width}: bare toggle in the 24px gutter`)
    expect(m.rule.left, `${width}: rule follows the toggle`).toBeGreaterThan(m.toggle.right)
    closeTo(m.rule.width, 1, `${width}: rule is a hairline`)
    closeTo(m.rule.bottom - m.rule.top, 24, `${width}: rule is 24 px tall`)
    closeTo(
      (m.rule.top + m.rule.bottom) / 2,
      (m.header.top + m.header.bottom) / 2,
      `${width}: rule is vertically centred`,
    )
    expect(m.titleSrOnly, `${width}: the one h1 is sr-only`).toBe(true)
    expect(m.title.width, `${width}: sr-only title width`).toBeLessThanOrEqual(1)
    expect(m.title.bottom - m.title.top, `${width}: sr-only title height`).toBeLessThanOrEqual(1)

    // Scope without a title: the overline is visible at 1440/1280 and hidden at
    // 1024 (the five labels plus both badges need the width there; the current
    // link still marks the section and the sr-only h1 keeps the identity).
    if (width >= 1280) {
      expect(m.overlineDisplay, `${width}: scope line visible`).not.toBe('none')
      expect(m.overline.width, `${width}: scope line has width`).toBeGreaterThan(0)
      expect(m.topnav.left, `${width}: nav starts after the scope line`).toBeGreaterThan(
        m.overline.right,
      )
      const scopeToNav = m.topnav.left - m.overline.right
      expect(scopeToNav, `${width}: no dead zone after the scope line`).toBeLessThanOrEqual(14)
    } else {
      expect(m.overlineDisplay, `${width}: scope line hidden`).toBe('none')
      expect(m.topnav.left, `${width}: nav starts after the rule`).toBeGreaterThan(m.rule.right)
    }
    expect(
      m.actions.left - m.lastLink.right,
      `${width}: remaining space sits on the right`,
    ).toBeGreaterThanOrEqual(12)
    expect(m.currentLinks, `${width}: exactly one current section link`).toBe(1)
    // Home is a no-op on `/`: no up-caret, no destination name (plan §1c).
    await expect(page.getByTestId('topnav-home')).not.toHaveAttribute('aria-label')
    await expect(page.getByTestId('topnav-home').locator('svg')).toHaveCount(0)
    await expect(page.getByTestId('band-brand')).toHaveCount(0)
    await expect(
      page.locator('[data-testid="petlog-mark"]'),
      `${width}: exactly one PetLog mark in the shell`,
    ).toHaveCount(1)

    // SUPERSESSION (owner-approved): the header hosts the ONLY sidebar toggle;
    // the sidebar hosts none. t12 moved it out of the right cluster, so assert
    // the right cluster is Search/theme/avatar only.
    const toggleInHeader = await page
      .getByTestId('app-header')
      .locator('[data-testid="sidebar-toggle"]')
      .count()
    expect(toggleInHeader, `${width}: header hosts the toggle`).toBe(1)
    const toggleInSidebar = await page
      .getByTestId('app-sidebar')
      .locator('[data-testid="sidebar-toggle"]')
      .count()
    expect(toggleInSidebar, `${width}: sidebar hosts no toggle`).toBe(0)
    expect(m.toggle.right, `${width}: toggle inside the band`).toBeLessThanOrEqual(m.header.right)
    const rightCluster = await page.getByTestId('app-header').evaluate((header) => {
      const profile = header.querySelector('[data-testid="header-profile"]')
      const group = profile?.parentElement
      return group === null || group === undefined
        ? []
        : [...group.children].map((child) => child.getAttribute('data-testid') ?? child.tagName)
    })
    expect(rightCluster, `${width}: right cluster has no toggle`).not.toContain('sidebar-toggle')
    expect(rightCluster, `${width}: right cluster keeps search/profile`).toEqual(
      expect.arrayContaining(['header-search', 'header-profile']),
    )

    // The four surviving links start after the pinned title block. The h1 can be
    // 2 px wider than the pin ("Appointments"), never the 80 px of the old
    // shrink-to-title row.
    expect(m.topnav.width, `${width}: nav row measured`).toBeGreaterThan(0)

    // The cards still share the 24 px gutter and run to the edge.
    closeTo(m.counters.left, m.main.left + 24, `${width}: cards in the 24px gutter`)
    closeTo(m.counters.right, m.viewport - 24, `${width}: cards reach viewport - 24`)
    closeTo(m.content.left, m.main.left, `${width}: content starts at the sidebar`)
    closeTo(m.content.right, m.viewport, `${width}: content reaches the viewport edge`)

    // D1 steps the column: 280 px from 1280, 248 px on the 1024–1279 band.
    closeTo(m.sidebar.width, width >= 1280 ? 280 : 248, `${width}: sidebar width step`)
  }
})

test('the household scope line keeps the nav row start stable', async ({ page }) => {
  await seedHousehold(page, { pets: [LAYOUT_PET] })
  await page.setViewportSize({ width: 1440, height: 900 })

  const navStarts: number[] = []
  for (const path of ['/', '/appointments']) {
    await openApp(page, path)
    const m = await measureDashboard(page)
    if (m.topnav === null) {
      throw new Error(`${path}: nav missing`)
    }
    navStarts.push(m.topnav.left)
  }
  // nav 02 has no title block; the household scope line is the same string on
  // every household section, so the row starts at the same x.
  expect(
    Math.abs(navStarts[0]! - navStarts[1]!),
    'household nav row start x is stable',
  ).toBeLessThanOrEqual(2)
})

test('the five-link pet band fits at 1024 with both badges (NAV-01)', async ({ page }) => {
  await seedHousehold(page, {
    pets: [LAYOUT_PET],
    vaccinations: [
      {
        id: 'e2e-layout-dose-overdue',
        petId: LAYOUT_PET.id,
        vaccineName: 'Rabies',
        vaccineTypeId: 'vaccine-rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
      {
        id: 'e2e-layout-dose-soon',
        petId: LAYOUT_PET.id,
        vaccineName: 'DHPP',
        vaccineTypeId: 'vaccine-dhpp',
        vaccinationDate: localDateISO(-355),
        nextDueDate: localDateISO(10),
      },
    ],
    appointments: [
      {
        id: 'e2e-layout-visit-upcoming',
        petId: LAYOUT_PET.id,
        // t13: the appointments badge counts scheduled visits strictly after
        // now, so this fixture has to be genuinely in the future.
        scheduledAt: minutesFromNow(120).toISOString(),
        purpose: 'Annual wellness',
      },
    ],
  })
  await page.setViewportSize({ width: 1024, height: 768 })
  await openApp(page, `/pets/${LAYOUT_PET.id}/vaccinations`)

  // The pet path keeps all five sections in the row, the current one marked,
  // the first slot reads Overview (option C) and is at rest, the breadcrumb is
  // present in its degraded 1024 form, and both badges are present (2 attention
  // doses + 1 scheduled upcoming visit, t13). The row metrics are compressed
  // below 1280 so the five links still fit beside the breadcrumb.
  await expect(page.locator('[data-testid^="topnav-"]')).toHaveCount(5)
  await expect(page.getByTestId('topnav-vaccinations')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByTestId('topnav-home')).toBeVisible()
  await expect(page.getByTestId('topnav-home')).toHaveText('Overview')
  await expect(page.getByTestId('topnav-home')).toHaveAttribute('href', `/pets/${LAYOUT_PET.id}`)
  await expect(page.getByTestId('topnav-home')).not.toHaveAttribute('aria-current')
  await expect(page.getByTestId('topnav-home')).not.toHaveAttribute('aria-label')
  await expect(page.getByTestId('topnav-home').locator('svg')).toHaveCount(0)
  await expect(page.getByTestId('page-section').locator('a')).toHaveAttribute('href', '/')
  await expect(page.getByTestId('page-section')).toContainText('Household')
  await expect(page.getByTestId('page-section')).toContainText(LAYOUT_PET.name)
  // Degraded breadcrumb: the pet-name half is hidden below 1280.
  await expect(page.locator('.app-breadcrumb-separator')).toBeHidden()
  await expect(page.locator('.app-breadcrumb-pet')).toBeHidden()
  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveAttribute('data-count', '2')
  await expect(page.getByTestId('nav-badge-appointments')).toHaveAttribute('data-count', '1')

  const m = await page.evaluate(() => {
    const nav = document.querySelector('[data-testid="topnav"]') as HTMLElement
    const header = document.querySelector('[data-testid="app-header"]') as HTMLElement
    const main = document.querySelector('[data-testid="app-scroll"]') as HTMLElement
    const navRight = nav.getBoundingClientRect().right
    const items = [...nav.querySelectorAll('a')].map((item) => {
      const box = item.getBoundingClientRect()
      return {
        testId: item.getAttribute('data-testid'),
        right: box.right,
        clipped: box.right > navRight + 0.5,
      }
    })
    return {
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      headerOverflow: header.scrollWidth - header.clientWidth,
      mainOverflow: main.scrollWidth - main.clientWidth,
      navClientWidth: nav.clientWidth,
      navScrollWidth: nav.scrollWidth,
      clipped: items.filter((item) => item.clipped),
      items,
    }
  })
  expect(m.documentOverflow, 'page overflow').toBeLessThanOrEqual(1)
  expect(m.headerOverflow, 'band overflow').toBeLessThanOrEqual(1)
  expect(m.mainOverflow, 'content overflow').toBeLessThanOrEqual(1)
  expect(m.navScrollWidth, 'nav fits its box').toBeLessThanOrEqual(m.navClientWidth)
  expect(m.clipped, `clipped nav items: ${JSON.stringify(m.clipped)}`).toEqual([])
})

test('the forced rail (<1024) hides the toggle entirely', async ({ page }) => {
  await seedHousehold(page, { pets: [LAYOUT_PET] })
  await page.setViewportSize({ width: 900, height: 800 })
  await openApp(page, '/')
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'collapsed')
  await expect(page.getByTestId('sidebar-toggle')).toHaveCount(0)
  await expectNoHorizontalOverflow(page, 'forced rail @900')
})

test('tables fill the main column; no centred max-width margin at 1440/1024', async ({ page }) => {
  await seedHousehold(page, { pets: [LAYOUT_PET] })

  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    await openApp(page, '/pets')
    await expect(page.getByTestId('pets-table')).toBeVisible()

    const m = await page.evaluate(() => {
      const rect = (selector: string) => {
        const element = document.querySelector(selector)
        if (element === null) {
          return null
        }
        const box = element.getBoundingClientRect()
        return { left: box.left, right: box.right, width: box.width }
      }
      return {
        viewport: window.innerWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        main: rect('[data-testid="app-scroll"]'),
        table: rect('[data-testid="pets-table"]'),
        content: rect('[data-testid="app-content"]'),
      }
    })
    expect(m.overflow, `${width}: horizontal overflow`).toBeLessThanOrEqual(1)
    if (m.main === null || m.table === null || m.content === null) {
      throw new Error(`${width}: layout landmarks missing`)
    }
    closeTo(m.table.left, m.main.left + 24, `${width}: table starts in the gutter`)
    closeTo(m.table.right, m.viewport - 24, `${width}: table reaches viewport - 24`)
    closeTo(m.content.right, m.viewport, `${width}: content reaches the viewport edge`)
  }
})
