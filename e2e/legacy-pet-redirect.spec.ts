/**
 * Owner decision Q2 — legacy `?pet=` bookmarks redirect to the path scope.
 *
 * The query pet scope was removed when the path became the only pet address, so
 * an old link must land on `/pets/<id>/<section>` (replacing the dead URL)
 * instead of silently showing the household list; an id that no longer exists
 * falls back to the household view with a visible notice, never a 404.
 *
 * Also produces the t11 screenshot evidence (profile address form in both
 * themes, a redirected scoped destination and the unknown-id notice).
 */
import { mkdirSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { localDateISO, openApp } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const SHOTS_DIR = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS_DIR, { recursive: true })

const BELLA: SeedPet = {
  id: 'e2e-pet-bella',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  dateOfBirth: localDateISO(-1300),
  weightKg: 12.4,
}
const MISO: SeedPet = { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

const OWNER_ADDRESS = '18 Rosario Street, Barangay Poblacion, Makati City 1210'

async function seedDemo(page: Page): Promise<void> {
  await seedHousehold(page, {
    pets: [BELLA, MISO],
    ownerName: 'Daniel Ludwig',
    ownerAddress: OWNER_ADDRESS,
    vaccinations: [
      {
        id: 'e2e-dose-rabies',
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccineTypeId: 'vaccine-rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
    ],
  })
}

/** The scoped section marker each page sets when the path fixes the pet. */
const SECTIONS = [
  ['appointments', 'pet-section-appointments', 'Appointments'],
  ['vaccinations', 'pet-section-vaccinations', 'Vaccinations'],
  ['records', 'pet-section-records', 'Health Records'],
  ['journal', 'pet-section-journal', 'Journal'],
] as const

test.describe('legacy ?pet= bookmarks (Q2)', () => {
  test('every section link replaces itself with the scoped path', async ({ page }) => {
    await seedDemo(page)
    await openApp(page, '/')
    const historyBefore = await page.evaluate(() => window.history.length)

    for (const [section, sectionTestId, sectionTitle] of SECTIONS) {
      await page.goto(`/${section}?pet=${BELLA.id}`)
      await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}/${section}$`))
      // Plan 09: the scoped section's visible h1 is the section name.
      await expect(page.getByTestId('page-title')).toHaveText(sectionTitle)
      await expect(page.getByTestId(sectionTestId)).toBeVisible()
      // The dead query scope is gone from the address bar.
      expect(new URL(page.url()).search).toBe('')
    }

    // The redirect replaced the history entry instead of stacking another one,
    // so Back never lands on a URL that redirects again.
    const historyAfter = await page.evaluate(() => window.history.length)
    expect(historyAfter).toBe(historyBefore + SECTIONS.length)
  })

  test('the other filters survive the redirect and only pet is dropped', async ({ page }) => {
    await seedDemo(page)
    await page.goto(`/vaccinations?pet=${BELLA.id}&status=overdue&sort=pet&dir=desc`)

    await expect(page).toHaveURL(
      new RegExp(`/pets/${BELLA.id}/vaccinations\\?status=overdue&sort=pet&dir=desc$`),
    )
    await expect(page.getByTestId('page-title')).toHaveText('Vaccinations')
    await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
  })

  test('All pets?pet=<id> opens that pet instead of the filtered table', async ({ page }) => {
    await seedDemo(page)
    await page.goto(`/pets?pet=${BELLA.id}`)

    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}$`))
    await expect(page.getByTestId('page-title')).toHaveText('Bella')
  })

  test('an unknown pet falls back to the household view with a notice, never a 404', async ({
    page,
  }) => {
    await seedDemo(page)
    await page.goto('/records?pet=demo-pet-that-left')

    // The dead pet scope is replaced by a one-shot notice param on the same
    // household view — never a redirect to a missing pet and never a 404.
    await expect(page).toHaveURL(/\/records\?petNotice=demo-pet-that-left$/)
    await expect(page.getByTestId('page-title')).toHaveText('Health Records')
    const notice = page.getByTestId('legacy-pet-notice')
    await expect(notice).toBeVisible()
    await expect(notice).toContainText('no longer matches a pet in this household')
    await expect(page.getByTestId('not-found')).toHaveCount(0)

    // All pets behaves the same way: household table + notice.
    await page.goto('/pets?pet=demo-pet-that-left')
    await expect(page).toHaveURL(/\/pets\?petNotice=demo-pet-that-left$/)
    await expect(page.getByTestId('page-title')).toHaveText('All pets')
    await expect(page.getByTestId('legacy-pet-notice')).toBeVisible()
  })

  test('a plain household URL shows no notice at all', async ({ page }) => {
    await seedDemo(page)
    await openApp(page, '/journal')
    await expect(page.getByTestId('legacy-pet-notice')).toHaveCount(0)
  })
})

test.describe('t11 screenshot evidence @shots', () => {
  const light = { width: 1440, height: 900 }
  const darkMedia = { colorScheme: 'dark' } as const

  async function storeTheme(page: Page, theme: 'light' | 'dark') {
    await page.evaluate((value) => {
      window.localStorage.setItem('pet-health.theme.v1', value)
    }, theme)
  }

  test('profile address form in light and dark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.setViewportSize(light)
    await seedDemo(page)
    await openApp(page, '/profile')

    await page.getByTestId('profile-owner-edit').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByTestId('profile-owner-address')).toHaveValue(OWNER_ADDRESS)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: path.join(SHOTS_DIR, 't11-profile-address-light-1440.png'),
      animations: 'disabled',
    })

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('profile-owner-edit')).toBeVisible()
    await storeTheme(page, 'dark')
    await page.emulateMedia(darkMedia)
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/dark/)

    await page.getByTestId('profile-owner-edit').click()
    await expect(dialog.getByTestId('profile-owner-address')).toHaveValue(OWNER_ADDRESS)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: path.join(SHOTS_DIR, 't11-profile-address-dark-1440.png'),
      animations: 'disabled',
    })
  })

  test('the scoped destination of a redirected legacy link', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.setViewportSize(light)
    await seedDemo(page)
    await page.goto(`/vaccinations?pet=${BELLA.id}`)

    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}/vaccinations$`))
    await expect(page.getByTestId('vaccinations-table')).toBeVisible()
    await page.waitForTimeout(250)
    await page.screenshot({
      path: path.join(SHOTS_DIR, 't11-legacy-redirect-vaccinations-1440.png'),
      animations: 'disabled',
    })
  })

  test('the unknown-id notice on the household view', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.setViewportSize(light)
    await seedDemo(page)
    await page.goto('/journal?pet=demo-pet-that-left')

    await expect(page).toHaveURL(/\/journal\?petNotice=demo-pet-that-left$/)
    await expect(page.getByTestId('legacy-pet-notice')).toBeVisible()
    await page.waitForTimeout(250)
    await page.screenshot({
      path: path.join(SHOTS_DIR, 't11-legacy-unknown-notice-1440.png'),
      animations: 'disabled',
    })
  })
})
