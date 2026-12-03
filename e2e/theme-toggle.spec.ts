/**
 * t12 · The theme toggle: one click always changes the appearance.
 *
 * Owner report: from dark, the button needed two clicks before the page turned
 * light. Mechanism: the preference cycle was `system → light → dark → system`,
 * so the first click from dark wrote `system` — and on a dark OS `system`
 * resolves back to dark. The second click then wrote `light`. The same defect
 * existed on first run: `system` on a light OS followed by a click wrote
 * `light`, which also repainted nothing.
 *
 * The fix keeps `system` as the stored first-run default, but the click
 * transition now writes the explicit opposite of the *resolved appearance*
 * (`dark → light`, `light → dark`) and the accessible name/title state that
 * next action. This spec drives the shipped preview and captures the before /
 * after frames in `docs/build/shots/` as the visual one-click proof.
 */
import { mkdirSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { openApp } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS, { recursive: true })

const THEME_KEY = 'pet-health.theme.v1'

const PET: SeedPet = { id: 'e2e-pet-theme', name: 'Bella', weightKg: 12.4 }

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await seedHousehold(page, { pets: [PET] })
})

const html = (page: Page) => page.locator('html')
const toggleOf = (page: Page) => page.getByTestId('header-theme-toggle')

type Preference = 'light' | 'dark' | 'system'

/** Pins the OS scheme, stores the preference and boots the app with both applied. */
async function openWith(
  page: Page,
  colorScheme: 'light' | 'dark',
  preference: Preference,
): Promise<void> {
  await page.emulateMedia({ colorScheme })
  await page.evaluate(({ key, value }) => window.localStorage.setItem(key, value), {
    key: THEME_KEY,
    value: preference,
  })
  await page.reload()
  await openApp(page)
  // The dashboard's data lands after the shell; wait for it so the frames are
  // the real page, not the loading skeleton.
  await expect(page.getByTestId('dashboard-overview')).toBeVisible()
}

async function storedPreference(page: Page): Promise<string | null> {
  return page.evaluate((key) => window.localStorage.getItem(key), THEME_KEY)
}

/** One click + a settle past the 400 ms circle reveal, then the after frame. */
async function clickAndCapture(page: Page, file: string): Promise<void> {
  await toggleOf(page).click()
  await page.waitForTimeout(600)
  await page.screenshot({
    path: path.join(SHOTS, file),
    animations: 'disabled',
  })
}

test('owner report: dark on a dark OS turns light in ONE click', async ({ page }) => {
  await openWith(page, 'dark', 'dark')
  await expect(html(page)).toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'dark')

  await page.screenshot({
    path: path.join(SHOTS, 't12-theme-dark-before.png'),
    animations: 'disabled',
  })

  await clickAndCapture(page, 't12-theme-dark-after-one-click.png')

  await expect(html(page), 'dark → light must need one click').not.toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'light')
  expect(await storedPreference(page), 'the click writes an explicit light choice').toBe('light')
  await expect(toggleOf(page)).toHaveAccessibleName('Switch to dark theme')
  await expect(toggleOf(page)).toHaveAttribute('title', 'Switch to dark theme')
  await expect(toggleOf(page)).toHaveAttribute('aria-description', /^Switch to dark theme/)

  // The explicit choice persists: a reload re-applies it (the pre-paint script
  // reads the same key before React mounts).
  await page.reload()
  await openApp(page)
  await expect(html(page)).not.toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'light')
})

test('light on a light OS turns dark in ONE click', async ({ page }) => {
  await openWith(page, 'light', 'light')
  await expect(html(page)).not.toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'light')

  await page.screenshot({
    path: path.join(SHOTS, 't12-theme-light-before.png'),
    animations: 'disabled',
  })

  await clickAndCapture(page, 't12-theme-light-after-one-click.png')

  await expect(html(page), 'light → dark must need one click').toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'dark')
  expect(await storedPreference(page), 'the click writes an explicit dark choice').toBe('dark')
  await expect(toggleOf(page)).toHaveAccessibleName('Switch to light theme')
  await expect(toggleOf(page)).toHaveAttribute('title', 'Switch to light theme')
})

test('the system default on a dark OS turns light in ONE click', async ({ page }) => {
  await openWith(page, 'dark', 'system')
  await expect(html(page)).toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'system')
  await expect(toggleOf(page)).toHaveAccessibleName('Switch to light theme')
  await expect(toggleOf(page)).toHaveAttribute('title', 'Switch to light theme')

  await toggleOf(page).click()

  await expect(html(page), 'system (dark OS) → light must need one click').not.toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'light')
  expect(await storedPreference(page)).toBe('light')
  await expect(toggleOf(page)).toHaveAccessibleName('Switch to dark theme')
})

test('the system default on a light OS turns dark in ONE click', async ({ page }) => {
  await openWith(page, 'light', 'system')
  await expect(html(page)).not.toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'system')
  await expect(toggleOf(page)).toHaveAccessibleName('Switch to dark theme')
  await expect(toggleOf(page)).toHaveAttribute('title', 'Switch to dark theme')

  await toggleOf(page).click()

  await expect(html(page), 'system (light OS) → dark must need one click').toHaveClass(/dark/)
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'dark')
  expect(await storedPreference(page)).toBe('dark')
  await expect(toggleOf(page)).toHaveAccessibleName('Switch to light theme')
})
