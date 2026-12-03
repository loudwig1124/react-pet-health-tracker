/**
 * t13 — both band badges are **scope-adaptive** (plan 10): a household route
 * counts every pet, `/pets/:id` counts that pet, and the copy names the scope.
 *
 * - Vaccinations = doses needing attention (overdue + due soon) in scope,
 *   matching the filtered list the page below would show.
 * - Appointments = scheduled visits strictly after `now` in scope, the same
 *   rule as the Appointments page's Upcoming view.
 *
 * The badges live in the existing lazy `NavAttentionBadge` island and read the
 * shared `computeHouseholdAttention` derivation (scoped in memory), so these
 * specs compare them with the rendered lists and prove the live/midnight
 * update without a reload.
 */
import { mkdirSync } from 'node:fs'
import path from 'node:path'

import { localDateISO, minutesAfter, minutesFromNow, openApp, todayMorning } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
mkdirSync(SHOTS, { recursive: true })

const BELLA: SeedPet = { id: 'e2e-badge-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO: SeedPet = { id: 'e2e-badge-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }
const COCO: SeedPet = { id: 'e2e-badge-coco', name: 'Coco', species: 'Dog', weightKg: 8.1 }

/** Scheduled-and-ahead visits for two pets, plus closed/past rows that never count. */
const BADGE_VISITS = [
  {
    id: 'badge-bella-soon',
    petId: BELLA.id,
    scheduledAt: minutesFromNow(120).toISOString(),
    purpose: 'Bella annual wellness',
  },
  {
    id: 'badge-miso-later',
    petId: MISO.id,
    scheduledAt: minutesFromNow(60 * 24).toISOString(),
    purpose: 'Miso check-up',
  },
  {
    id: 'badge-bella-past-scheduled',
    petId: BELLA.id,
    scheduledAt: minutesFromNow(-60 * 24).toISOString(),
    purpose: 'Bella past scheduled',
  },
  {
    id: 'badge-bella-completed',
    petId: BELLA.id,
    scheduledAt: minutesFromNow(-60 * 48).toISOString(),
    status: 'completed' as const,
    purpose: 'Bella completed',
  },
  {
    id: 'badge-miso-cancelled',
    petId: MISO.id,
    scheduledAt: minutesFromNow(60 * 48).toISOString(),
    status: 'cancelled' as const,
    purpose: 'Miso cancelled',
  },
]

/** One overdue dose for Bella and one due-soon dose for Miso exercise the scope. */
const BADGE_DOSES = [
  {
    id: 'badge-dose-rabies',
    petId: BELLA.id,
    vaccineName: 'Rabies',
    vaccineTypeId: 'vaccine-rabies',
    vaccinationDate: localDateISO(-400),
    nextDueDate: localDateISO(-35),
  },
  {
    id: 'badge-dose-felv',
    petId: MISO.id,
    vaccineName: 'FeLV',
    vaccineTypeId: 'vaccine-felv',
    vaccinationDate: localDateISO(-355),
    nextDueDate: localDateISO(10),
  },
]

test('household badge counts every scheduled upcoming visit and matches the Upcoming list', async ({
  page,
}) => {
  await seedHousehold(page, {
    pets: [BELLA, MISO, COCO],
    appointments: BADGE_VISITS,
    vaccinations: BADGE_DOSES,
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, '/appointments')
  await expect(page.getByTestId('appointments-table')).toBeVisible()

  // The page's Upcoming view is the reference for the appointment count.
  await expect(page.locator('[data-testid^="appointment-row-"]')).toHaveCount(2)

  const appointments = page.getByTestId('nav-badge-appointments')
  await expect(appointments).toBeVisible()
  await expect(appointments).toHaveAttribute('data-count', '2')
  await expect(appointments).toHaveAttribute('title', 'Household · 2 scheduled visits')
  await expect(appointments).toHaveAttribute('aria-label', 'Household · 2 scheduled visits')

  // Household scope counts both attention doses (1 overdue + 1 due soon).
  const vaccinations = page.getByTestId('nav-badge-vaccinations')
  await expect(vaccinations).toHaveAttribute('data-count', '2')
  await expect(vaccinations).toHaveAttribute('title', 'Household · 1 overdue · 1 due soon')
  await expect(vaccinations).toHaveAttribute('aria-label', 'Household · 1 overdue · 1 due soon')

  // Band frame at 1440 with both badges in household scope.
  await page.getByTestId('app-header').screenshot({
    path: path.join(SHOTS, 't13-band-1440-both-badges.png'),
    animations: 'disabled',
  })
})

test('pet routes count only that pet, in both badges and in their copy', async ({ page }) => {
  await seedHousehold(page, {
    pets: [BELLA, MISO, COCO],
    appointments: BADGE_VISITS,
    vaccinations: BADGE_DOSES,
  })
  await page.setViewportSize({ width: 1440, height: 900 })

  // Bella: one upcoming visit and one overdue dose. The page's Upcoming list has
  // one row; the household list has two.
  await openApp(page, `/pets/${BELLA.id}/appointments`)
  await expect(page.getByTestId('appointments-table')).toBeVisible()
  await expect(page.locator('[data-testid^="appointment-row-"]')).toHaveCount(1)
  const appointments = page.getByTestId('nav-badge-appointments')
  await expect(appointments).toHaveAttribute('data-count', '1')
  await expect(appointments).toHaveAttribute('title', 'Bella · 1 scheduled visit')
  await expect(appointments).toHaveAttribute('aria-label', 'Bella · 1 scheduled visit')
  const vaccinations = page.getByTestId('nav-badge-vaccinations')
  await expect(vaccinations).toHaveAttribute('data-count', '1')
  await expect(vaccinations).toHaveAttribute('title', 'Bella · 1 overdue · 0 due soon')
  await expect(vaccinations).toHaveAttribute('aria-label', 'Bella · 1 overdue · 0 due soon')

  // Band frame on the pet route: both badges carry the scoped numbers.
  await page.getByTestId('app-header').screenshot({
    path: path.join(SHOTS, 't13-band-1440-both-badges-pet.png'),
    animations: 'disabled',
  })

  // Miso: one upcoming visit and one due-soon dose; no overdue.
  await openApp(page, `/pets/${MISO.id}/vaccinations`)
  await expect(page.getByTestId('nav-badge-appointments')).toHaveAttribute('data-count', '1')
  await expect(page.getByTestId('nav-badge-appointments')).toHaveAttribute(
    'title',
    'Miso · 1 scheduled visit',
  )
  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveAttribute('data-count', '1')
  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveAttribute(
    'title',
    'Miso · 0 overdue · 1 due soon',
  )

  // Coco: nothing needs attention and nothing is booked — no zero pill.
  await openApp(page, `/pets/${COCO.id}`)
  await expect(page.getByTestId('nav-badge-appointments')).toHaveCount(0)
  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveCount(0)

  // Back at household scope, every pet counts again.
  await openApp(page, '/')
  await expect(page.getByTestId('nav-badge-appointments')).toHaveAttribute('data-count', '2')
  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveAttribute('data-count', '2')
})

test('zero hides the badge; a booking and a cancellation update it without a reload', async ({
  page,
}) => {
  await seedHousehold(page, { pets: [BELLA] })
  await openApp(page, '/appointments')
  await expect(page.getByTestId('appointments-table')).toBeVisible()
  await expect(page.getByTestId('nav-badge-appointments')).toHaveCount(0)

  // Book a visit through the UI: the live query must light the badge.
  await page.getByTestId('appointment-book').click()
  await expect(page.getByTestId('booking-form')).toBeVisible()
  await page.getByTestId('booking-pet').selectOption(BELLA.id)
  await page.getByTestId('booking-clinic').fill('Paws & Claws')
  await page.getByTestId('booking-purpose').fill('Badge booking')
  await page.getByTestId('booking-date').fill(localDateISO(3))
  await page.getByTestId('booking-time').fill('10:30')
  await page.getByTestId('booking-submit').click()
  await expect(page.getByTestId('booking-form')).toHaveCount(0)

  const badge = page.getByTestId('nav-badge-appointments')
  await expect(badge).toHaveAttribute('data-count', '1')
  await expect(badge).toHaveAttribute('title', 'Household · 1 scheduled visit')
  // Still on the same client-side route: no reload happened.
  expect(new URL(page.url()).pathname).toBe('/appointments')

  // Cancel the booked visit: the badge goes back to nothing without a reload.
  const row = page.locator('[data-testid^="appointment-row-"]').filter({ hasText: 'Badge booking' })
  await expect(row).toBeVisible()
  const testId = (await row.getAttribute('data-testid')) ?? ''
  const id = testId.replace('appointment-row-', '')
  await page.getByTestId(`appointment-actions-${id}`).click()
  await page.getByTestId(`appointment-cancel-${id}`).click()
  await expect(page.getByTestId('appointment-cancel-form')).toBeVisible()
  await page.getByTestId('appointment-cancel-reason').fill('Owner unwell')
  await page.getByTestId('appointment-confirm-cancel').click()
  await expect(page.getByTestId('nav-badge-appointments')).toHaveCount(0)
  expect(new URL(page.url()).pathname).toBe('/appointments')
})

test('a dose correction updates the Vaccinations badge without a reload', async ({ page }) => {
  await seedHousehold(page, {
    pets: [BELLA],
    vaccinations: [
      {
        id: 'badge-correct-dose',
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccineTypeId: 'vaccine-rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
    ],
  })
  await openApp(page, '/vaccinations')
  const badge = page.getByTestId('nav-badge-vaccinations')
  await expect(badge).toHaveAttribute('data-count', '1')
  await expect(badge).toHaveAttribute('title', 'Household · 1 overdue · 0 due soon')

  // Correct the misclicked dose through the existing Manage → Edit surface.
  await page.getByTestId('vaccination-manage-badge-correct-dose').click()
  await page.getByTestId('vaccination-manage-edit-badge-correct-dose').click()
  await expect(page.getByTestId('vaccination-form')).toBeVisible()
  await page.getByTestId('vaccination-date').fill(localDateISO(-2))
  await page.getByTestId('vaccination-submit').click()
  await expect(page.getByTestId('vaccination-form')).toHaveCount(0)

  // Live query: the badge is gone with no reload and no navigation.
  await expect(page.getByTestId('nav-badge-vaccinations')).toHaveCount(0)
  expect(new URL(page.url()).pathname).toBe('/vaccinations')
})

test('the minute tick drops a visit the moment it is no longer upcoming', async ({ page }) => {
  // A controllable clock so the one-minute tick can cross the visit instant.
  const clockStart = todayMorning()
  await page.clock.install({ time: clockStart })
  const visitAt = minutesAfter(clockStart, 2).toISOString()
  await seedHousehold(page, {
    pets: [BELLA],
    appointments: [
      { id: 'badge-tick-visit', petId: BELLA.id, scheduledAt: visitAt, purpose: 'Clock visit' },
    ],
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page, '/')

  const badge = page.getByTestId('nav-badge-appointments')
  await expect(badge).toHaveAttribute('data-count', '1')

  // Two minutes later the visit's instant has passed; the hook's minute tick +
  // live derivation must drop it without any reload or row write.
  await page.clock.fastForward(120_000)
  await expect(badge).toHaveCount(0)
})
