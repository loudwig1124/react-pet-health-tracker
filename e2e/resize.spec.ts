import { expectNoHorizontalOverflow, openApp } from './support/app'
import { seedHousehold, type SeedPet } from './support/household'

const RESIZE_PET: SeedPet = { id: 'e2e-pet-resize', name: 'Biscuit', weightKg: 12.4 }

test.beforeEach(async ({ page }) => {
  await seedHousehold(page, { pets: [RESIZE_PET] })
})
/**
 * Live-resize gate (06 §2 M5, 03 §1 responsive table): 1440 → 1024 → 900 on
 * every composition that has its own responsive rule. The sidebar must
 * collapse only below its 1024 px floor (the footer degrades to avatar-only there), the
 * document must never scroll sideways, and the journal editor must convert to
 * a Sheet below 1280 px — all without console errors.
 *
 * The dashboard case is green from M1; the table, journal-editor and pet-detail
 * cases are extended in as their milestones land (06 §2 M2/M3/M4).
 */
import { expect, test } from './support/fixtures'

// The 01 Title Band is one 76 px row at every width (it lines up with the
// sidebar brand row), so only the sidebar mode changes across the breakpoints.
const SIZES = [
  { width: 1440, height: 900, sidebar: 'expanded', header: 76 },
  { width: 1024, height: 768, sidebar: 'expanded', header: 76 },
  { width: 900, height: 800, sidebar: 'collapsed', header: 76 },
] as const

test('dashboard: 1440 → 1024 → 900 keeps the rail, avatar footer and no overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page)

  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height })
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', size.sidebar)
    // The header height eases across the breakpoint; poll rather than reading
    // the first frame of the transition.
    await expect
      .poll(
        async () =>
          await page
            .getByTestId('app-header')
            .evaluate((element) => element.getBoundingClientRect().height),
        { timeout: 1500 },
      )
      .toBe(size.header)
    await expectNoHorizontalOverflow(page, `dashboard @${size.width}`)

    if (size.width < 1024) {
      // Forced rail: the top nav and the avatar stay reachable at every width.
      await expect(page.getByTestId('footer-owner-name')).toHaveCount(0)
      await expect(page.getByTestId('header-profile')).toBeVisible()
      const label = await page.getByTestId('header-profile').getAttribute('aria-label')
      expect(label ?? '').toMatch(/profile/i)
      await expect(page.getByTestId('sidebar-toggle')).toHaveCount(0)
      await expect(page.getByTestId('topnav-journal')).toBeVisible()
    }
  }

  // Back up: the rail expands again at 1440 and the avatar stays in the nav.
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')
  await expect(page.getByTestId('header-profile')).toBeVisible()
  await expectNoHorizontalOverflow(page, 'dashboard @1440 again')
})

test('a table (/pets) collapses the rail and never scrolls the page sideways', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, '/pets')
  await expect(page.getByTestId('pets-table')).toBeVisible()

  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height })
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', size.sidebar)
    await expect(page.getByTestId('pets-table')).toBeVisible()
    await expectNoHorizontalOverflow(page, `pets table @${size.width}`)
    if (size.width < 1024) {
      await expect(page.getByTestId('header-profile')).toBeVisible()
    }
  }
})

test('the journal editor converts to a Sheet below 1280 and back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, '/journal')

  await expect(page.getByTestId('journal-editor')).toHaveAttribute('data-mode', 'inline')
  await expect(page.getByTestId('journal-editor')).toBeVisible()

  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')
  // The same draft opens in a Sheet instead of the third column.
  await expect(page.getByTestId('journal-editor')).toHaveAttribute('data-mode', 'sheet')
  await expect(page.getByTestId('journal-sheet')).toBeVisible()
  await expectNoHorizontalOverflow(page, 'journal sheet @1024')

  await page.setViewportSize({ width: 900, height: 800 })
  await expect(page.getByTestId('journal-editor')).toHaveAttribute('data-mode', 'sheet')
  await expect(page.getByTestId('journal-sheet')).toBeVisible()
  await expectNoHorizontalOverflow(page, 'journal sheet @900')

  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByTestId('journal-editor')).toHaveAttribute('data-mode', 'inline')
  await expect(page.getByTestId('journal-sheet')).toHaveCount(0)
})

test('a pet overview and its scoped sections keep the layout at every width', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, `/pets/${RESIZE_PET.id}`)
  await expect(page.getByTestId('pet-detail')).toBeVisible()
  await expect(page.getByTestId('pet-section-overview')).toBeVisible()

  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height })
    await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', size.sidebar)
    await expect(page.getByTestId('pet-name')).toHaveText(RESIZE_PET.name)
    await expect(page.getByTestId('pet-about')).toBeVisible()
    await expect(page.getByTestId('topnav-vaccinations')).toBeVisible()
    await expectNoHorizontalOverflow(page, `pet detail @${size.width}`)
  }

  // The top nav is the per-pet navigation: the same item opens the scoped section.
  await page.getByTestId('topnav-vaccinations').click()
  await expect(page).toHaveURL(new RegExp(`/pets/${RESIZE_PET.id}/vaccinations$`))
  await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
  await expectNoHorizontalOverflow(page, 'scoped vaccinations @1440')
})
