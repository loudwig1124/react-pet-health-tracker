import type { Page } from '@playwright/test'

import { ROUTES, expectNoHorizontalOverflow, expectTitle, openApp } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, TEST_OWNER_NAME, type SeedPet } from './support/household'

/** From M4 a fresh browser context shows the first-run takeover on any path. */
const SHELL_PET: SeedPet = { id: 'e2e-pet-shell', name: 'Biscuit', weightKg: 12.4 }

test.beforeEach(async ({ page }) => {
  await seedHousehold(page, { pets: [SHELL_PET] })
})

const SECTIONS = [
  ['home', 'Home'],
  ['appointments', 'Appointments'],
  ['vaccinations', 'Vaccinations'],
  ['records', 'Health Records'],
  ['journal', 'Journal'],
] as const

/** Waits for every route's lazy chunk to have rendered past the fallback. */
async function expectRouteReady(page: Page, path: string, title: string): Promise<void> {
  await page.goto(path)
  await expect(page.getByTestId('app-shell')).toBeVisible()
  await expect(page.getByTestId('page-title')).toHaveText(title)
}

test('boots at 1440: five top-nav sections, pets sidebar, profile avatar and 64px header', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page)

  await expectTitle(page, 'Home')
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')

  // The sidebar is pets only: no destination rows, no Profile footer.
  await expect(page.getByTestId('nav-dashboard')).toHaveCount(0)
  await expect(page.getByTestId('nav-pets')).toHaveCount(0)
  await expect(page.getByTestId('nav-profile')).toHaveCount(0)
  await expect(page.getByTestId('footer-owner-name')).toHaveCount(0)
  await expect(page.getByTestId('sidebar-pet-e2e-pet-shell')).toBeVisible()
  await expect(page.getByTestId('sidebar-add-pet')).toBeVisible()
  await expect(page.getByTestId('sidebar-all-pets')).toHaveAttribute('href', '/pets')

  for (const [key] of SECTIONS) {
    const item = page.getByTestId(`topnav-${key}`)
    await expect(item).toBeVisible()
    await expect(item.locator('svg')).toBeVisible()
  }
  await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByTestId('sidebar-brand')).toHaveAttribute('aria-label', 'PetLog — Home')
  await expect(page.getByTestId('header-theme-toggle')).toHaveAccessibleName(
    'Theme: system (light)',
  )
  await expect(page.getByTestId('header-profile')).toHaveAttribute(
    'aria-label',
    `Profile — ${TEST_OWNER_NAME}`,
  )

  const headerHeight = await page
    .getByTestId('app-header')
    .evaluate((element) => element.getBoundingClientRect().height)
  expect(headerHeight).toBe(64)
  await expectNoHorizontalOverflow(page)
})

test('boots at 1024 directly: expanded by default, collapse is remembered', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await expectRouteReady(page, ROUTES.journal, 'Journal')

  // 1024 is the floor, not a collapse band: the sidebar only collapses on request.
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')
  await page.reload()
  await expect(page.getByTestId('page-title')).toHaveText('Journal')
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'expanded')
  await expect(page.getByTestId('header-profile')).toBeVisible()
  await expectNoHorizontalOverflow(page)

  // Collapsing is the user's choice, and it survives a reload.
  await page.getByTestId('sidebar-toggle').click()
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'collapsed')
  await page.reload()
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'collapsed')
})

test('every route deep-links and survives reload, including a scoped deep link', async ({
  page,
}) => {
  const routes: readonly (readonly [string, string])[] = [
    [ROUTES.dashboard, 'Home'],
    [ROUTES.pets, 'All pets'],
    [ROUTES.appointments, 'Appointments'],
    [ROUTES.vaccinations, 'Vaccinations'],
    [ROUTES.records, 'Health Records'],
    [ROUTES.journal, 'Journal'],
    [ROUTES.profile, 'Profile'],
  ]

  for (const [path, title] of routes) {
    await expectRouteReady(page, path, title)
    await page.reload()
    await expect(page.getByTestId('page-title')).toHaveText(title)
    await expect(page.getByTestId('app-sidebar')).toBeVisible()
  }

  // The path is the pet scope: every section survives a reload with the pet.
  for (const section of ['appointments', 'vaccinations', 'records', 'journal'] as const) {
    const path = `/pets/${SHELL_PET.id}/${section}`
    await expectRouteReady(page, path, SHELL_PET.name)
    await expect(page.getByTestId(`topnav-${section}`)).toHaveAttribute('aria-current', 'page')
    await expect(page.getByTestId(`pet-section-${section}`)).toBeVisible()
    await page.reload()
    await expect(page.getByTestId('page-title')).toHaveText(SHELL_PET.name)
    await expect(page.getByTestId(`pet-section-${section}`)).toBeVisible()
  }

  // The overview is the pet landing page and reads Home as active.
  await expectRouteReady(page, `/pets/${SHELL_PET.id}`, SHELL_PET.name)
  await expect(page.getByTestId('pet-detail-route')).toHaveAttribute('data-pet-id', SHELL_PET.id)
  await expect(page.getByTestId('pet-detail-route')).toHaveAttribute('data-pet-section', 'overview')
  await expect(page.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')

  // The old tab deep links redirect instead of 404ing.
  await page.goto(`/pets/${SHELL_PET.id}/health`)
  await expect(page).toHaveURL(new RegExp(`/pets/${SHELL_PET.id}$`))
  await expect(page.getByTestId('page-title')).toHaveText(SHELL_PET.name)
})

test('mouse navigation keeps the pet scope and Home clears it', async ({ page }) => {
  await openApp(page)
  await page.getByTestId(`sidebar-pet-${SHELL_PET.id}`).click()
  await expectTitle(page, SHELL_PET.name)

  // From a selected pet every section opens its scoped route.
  for (const [key, title] of SECTIONS) {
    if (key === 'home') {
      continue
    }
    await page.getByTestId(`topnav-${key}`).click()
    await expect(page).toHaveURL(new RegExp(`/pets/${SHELL_PET.id}/${key}$`))
    await expect(page.getByTestId(`topnav-${key}`)).toHaveAttribute('data-active', 'true')
    await expect(page.getByTestId(`topnav-${key}`)).toHaveAttribute('aria-current', 'page')
    await expect(page.getByTestId(`pet-section-${key}`)).toBeVisible()
    await expect(page.getByTestId('page-title')).toHaveText(SHELL_PET.name)
    void title
  }

  // Clicking the already-selected pet returns to its overview (decision 2).
  await page.getByTestId(`sidebar-pet-${SHELL_PET.id}`).click()
  await expect(page).toHaveURL(new RegExp(`/pets/${SHELL_PET.id}$`))
  await expect(page.getByTestId('pet-detail')).toBeVisible()

  // Home/the logo clears the scope (decision 1).
  await page.getByTestId('topnav-home').click()
  await expect(page).toHaveURL(/\/$/)
  await expectTitle(page, 'Home')
  await page.getByTestId(`sidebar-pet-${SHELL_PET.id}`).click()
  await page.getByTestId('sidebar-brand').click()
  await expect(page).toHaveURL(/\/$/)
  await expectTitle(page, 'Home')
})

test('household sections open without a pet, and the avatar reaches Profile', async ({ page }) => {
  await openApp(page)

  for (const [key, title] of SECTIONS) {
    if (key === 'home') {
      continue
    }
    await page.getByTestId(`topnav-${key}`).click()
    await expect(page).toHaveURL(new RegExp(`/${key}$`))
    await expect(page.getByTestId('page-title')).toHaveText(title)
    await expect(page.getByTestId(`topnav-${key}`)).toHaveAttribute('aria-current', 'page')
  }

  // A household section has no selected pet, so a pet row opens its overview
  // (07 §3.2 rule 3) rather than inventing a section scope.
  await page.getByTestId('topnav-appointments').click()
  await page.getByTestId(`sidebar-pet-${SHELL_PET.id}`).click()
  await expect(page).toHaveURL(new RegExp(`/pets/${SHELL_PET.id}$`))
  await expect(page.getByTestId('page-title')).toHaveText(SHELL_PET.name)

  await page.getByTestId('header-profile').click()
  await expect(page).toHaveURL(/\/profile$/)
  await expectTitle(page, 'Profile')
})

test('the theme toggle sits beside the avatar and cycles the tri-state', async ({ page }) => {
  await openApp(page)

  const toggle = page.getByTestId('header-theme-toggle')
  await expect(toggle).toHaveAccessibleName('Theme: system (light)')
  await expect(toggle).toHaveAttribute('aria-description', 'Switch to light theme')
  await expect(toggle).not.toHaveAttribute('aria-pressed')
  const box = await toggle.boundingBox()
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(36)
  expect(box?.width ?? 0).toBeLessThanOrEqual(40)

  await toggle.click()
  await expect(toggle).toHaveAccessibleName('Theme: light')
  await expect(page.locator('html')).not.toHaveClass(/dark/)

  await toggle.click()
  await expect(toggle).toHaveAccessibleName('Theme: dark')
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await toggle.click()
  await expect(toggle).toHaveAccessibleName('Theme: system (light)')
  await expect(toggle).toHaveAttribute('aria-description', 'Switch to light theme')
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})

test('live resize 1440 → 1024 → 900 keeps the top nav and forces the rail', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page)
  const sidebar = page.getByTestId('app-sidebar')
  await expect(sidebar).toHaveAttribute('data-state', 'expanded')
  await expectNoHorizontalOverflow(page, '1440')

  await page.setViewportSize({ width: 1024, height: 768 })
  // The floor itself still shows the expanded sidebar.
  await expect(sidebar).toHaveAttribute('data-state', 'expanded')
  const header1024 = await page
    .getByTestId('app-header')
    .evaluate((element) => element.getBoundingClientRect().height)
  expect(header1024).toBe(64)
  await expect(page.getByTestId('header-profile')).toBeVisible()
  await expectNoHorizontalOverflow(page, '1024')

  await page.getByTestId('sidebar-toggle').click()
  await expect(sidebar).toHaveAttribute('data-state', 'collapsed')

  await page.setViewportSize({ width: 900, height: 800 })
  await expect(sidebar).toHaveAttribute('data-state', 'collapsed')
  await expect
    .poll(
      async () =>
        await page
          .getByTestId('app-header')
          .evaluate((element) => element.getBoundingClientRect().height),
      { timeout: 1000 },
    )
    .toBe(56)
  await expect(page.getByTestId('sidebar-toggle')).toHaveCount(0)
  await expect(page.getByTestId('header-profile')).toBeVisible()
  await expect(page.getByTestId('footer-owner-name')).toHaveCount(0)
  await expect(page.getByTestId('sidebar-pet-e2e-pet-shell')).toHaveAttribute(
    'aria-label',
    new RegExp(`^${SHELL_PET.name} — `),
  )
  await expectNoHorizontalOverflow(page, '900')
})

test('adds a pet from the sidebar and selects the new pet (decision 3)', async ({ page }) => {
  await openApp(page)
  await page.getByTestId('sidebar-add-pet').click()
  await expect(page.getByTestId('pet-form')).toBeVisible()
  await page.getByLabel('Name').fill('Coco')
  await page.getByLabel('Species').selectOption('Dog')
  await page.getByLabel('Date of birth').fill('2022-05-01')
  await page.getByLabel('Weight (kg)').fill('8.1')
  await page.getByTestId('pet-form-submit').click()

  await expect(page.getByTestId('pet-form')).toHaveCount(0)
  await expect(page).toHaveURL(new RegExp('/pets/[^/]+$'))
  await expect(page.getByTestId('page-title')).toHaveText('Coco')
})

test('creating from /pets?new=1 selects the new pet (T6-03)', async ({ page }) => {
  await openApp(page, '/pets?new=1')
  const form = page.getByTestId('pet-form')
  await expect(form).toBeVisible()
  await form.getByLabel('Name').fill('Coco')
  await form.getByLabel('Species').selectOption('Dog')
  await form.getByLabel('Date of birth').fill('2022-05-01')
  await form.getByLabel('Weight (kg)').fill('8.1')
  await page.getByTestId('pet-form-submit').click()

  await expect(page.getByTestId('pet-form')).toHaveCount(0)
  await expect(page).toHaveURL(/\/pets\/[^/]+$/)
  await expect(page.getByTestId('page-title')).toHaveText('Coco')
})

test('focus inside the Add pet dialog stays visible', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 })
  await openApp(page, '/pets')
  await page.getByTestId('pet-add').click()
  await expect(page.getByTestId('pet-form')).toBeVisible()

  // Tab is only used inside the dialog here: no global shortcut is involved.
  await page.keyboard.press('Tab')
  const focus = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null
    if (element === null) {
      return null
    }
    const style = getComputedStyle(element)
    return {
      label: element.getAttribute('aria-label') ?? element.textContent?.trim() ?? element.id,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      boxShadow: style.boxShadow,
    }
  })
  expect(focus).not.toBeNull()
  expect(focus?.label.length).toBeGreaterThan(0)
  const visible =
    (focus?.outlineStyle !== 'none' && parseFloat(focus?.outlineWidth ?? '0') > 0) ||
    (focus?.boxShadow !== 'none' && (focus?.boxShadow ?? '').length > 0)
  expect(visible, `focus indicator missing on ${focus?.label}`).toBe(true)
})

test('works at 360 px: forced rail, scrollable top nav, no sideways page scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openApp(page)

  // The shell already knows how to collapse: below 1024 the pets list is a
  // 72 px rail, the top nav scrolls inside itself, and the page never expands.
  await expect(page.getByTestId('app-sidebar')).toHaveAttribute('data-state', 'collapsed')
  await expect(page.getByTestId('topnav-home')).toBeVisible()
  await expect(page.getByTestId('header-profile')).toBeVisible()
  await expect(page.getByTestId('page-title')).toHaveText('Home')
  await expectNoHorizontalOverflow(page, '360 px shell')
  const navScrolls = await page.getByTestId('topnav').evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }))
  // The nav is the only horizontal scroller; its items are never clipped away.
  expect(navScrolls.scrollWidth).toBeGreaterThanOrEqual(navScrolls.clientWidth)
  await page.getByTestId('topnav-journal').click()
  await expect(page.getByTestId('page-title')).toHaveText('Journal')
  await expectNoHorizontalOverflow(page, '360 px journal')
})

test('/settings is not a route: it lands on the in-shell 404', async ({ page }) => {
  await openApp(page, '/settings')

  await expect(page.getByTestId('not-found')).toBeVisible()
  await expectTitle(page, 'Page not found')
  // The shell stays mounted so the top nav remains the way back.
  await expect(page.getByTestId('app-sidebar')).toBeVisible()
  await expect(page.getByTestId('topnav-home')).toBeVisible()
  await expect(page).toHaveURL(/\/settings$/)

  await page.getByRole('link', { name: /back to home/i }).click()
  await expectTitle(page, 'Home')
  await expectNoHorizontalOverflow(page)
})
