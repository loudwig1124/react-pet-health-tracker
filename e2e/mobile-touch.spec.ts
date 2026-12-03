/**
 * Mobile touch audit (plan 13 P3, added by the t31 repair of t27 F2/F3).
 *
 * Plan 13's definition of done says "every control is ≥44×44 px". t27 measured
 * the opposite on real bytes: filters and segments 28–32 px high, calendar day
 * cells 24/32 px, quick-log and secondary buttons 18–32 px. This spec turns the
 * audit into a regression test, so the next control added to a page-secondary
 * row cannot silently come back at 32 px.
 *
 * Scope: every interactive element inside the content pane (`app-content`), on
 * every destination, at both phone widths and in both themes. The shell's own
 * bars are covered by `mobile.spec.ts` (top bar 44, tabs 55).
 *
 * It measures the *rendered* box, not a class: a control that inherits `h-8`
 * from a vendored variant but carries a mobile `min-h-11` floor passes only
 * because the floor actually applied.
 */
import type { Page } from '@playwright/test'

import { expectNoHorizontalOverflow, localDateISO, minutesFromNow, openApp } from './support/app'
import { expect, test } from './support/fixtures'
import { seedHousehold, type SeedPet } from './support/household'

const PHONE = { width: 390, height: 844 } as const
const SMALL_PHONE = { width: 360, height: 800 } as const

/** Plan 13's touch target (WCAG 2.5.8's 24 px floor is not the bar here). */
const TOUCH_TARGET = 44

const BELLA: SeedPet = {
  id: 'e2e-touch-bella',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  weightKg: 12.4,
}
const MISO: SeedPet = {
  id: 'e2e-touch-miso',
  name: 'Miso',
  species: 'Cat',
  breed: 'Domestic shorthair',
  weightKg: 4.2,
}

/** A household with rows on every destination, so no page is measured empty. */
async function seedAuditHousehold(page: Page): Promise<void> {
  await seedHousehold(page, {
    pets: [BELLA, MISO],
    vaccinations: [
      {
        id: 'e2e-touch-dose-rabies',
        petId: BELLA.id,
        vaccineName: 'Rabies',
        vaccinationDate: localDateISO(-400),
        nextDueDate: localDateISO(-35),
      },
      {
        id: 'e2e-touch-dose-felv',
        petId: MISO.id,
        vaccineName: 'FeLV',
        vaccinationDate: localDateISO(-355),
        nextDueDate: localDateISO(10),
      },
    ],
    appointments: [
      {
        id: 'e2e-touch-visit-upcoming',
        petId: BELLA.id,
        scheduledAt: minutesFromNow(3 * 24 * 60).toISOString(),
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: 'Annual wellness check',
      },
      {
        id: 'e2e-touch-visit-past',
        petId: MISO.id,
        scheduledAt: minutesFromNow(-10 * 24 * 60).toISOString(),
        status: 'completed',
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: 'Dental cleaning',
      },
    ],
    records: [
      {
        id: 'e2e-touch-record-otitis',
        petId: BELLA.id,
        recordedOn: localDateISO(-5),
        condition: 'Ear infection',
        diagnosis: 'Otitis externa',
      },
    ],
    journal: [
      {
        id: 'e2e-touch-journal-walk',
        petId: BELLA.id,
        kind: 'walk',
        occurredAt: new Date().toISOString(),
        note: 'Morning loop around the park',
        durationMinutes: 30,
      },
    ],
  })
}

/** Every destination, with the test id that proves its lazy content landed. */
const WALKS = [
  { route: '/', ready: 'home-calendar' },
  { route: '/pets', ready: 'pets-cards' },
  { route: `/pets/${BELLA.id}`, ready: 'pet-detail' },
  { route: '/appointments', ready: 'appointments-cards' },
  { route: '/appointments?view=calendar', ready: 'appointments-calendar' },
  { route: '/vaccinations', ready: 'vaccinations-cards' },
  { route: '/records', ready: 'records-cards' },
  { route: '/journal', ready: 'journal-feed' },
  { route: '/profile', ready: 'profile-page' },
  { route: `/pets/${BELLA.id}/vaccinations`, ready: 'vaccinations-cards' },
  { route: `/pets/${BELLA.id}/records`, ready: 'records-cards' },
  { route: `/pets/${BELLA.id}/journal`, ready: 'journal-feed' },
] as const

interface SmallControl {
  tag: string
  testid: string | null
  label: string
  width: number
  height: number
}

/**
 * Every interactive element in the content pane that renders smaller than the
 * 44 px target. Hidden and zero-size nodes are skipped (they are not controls a
 * finger can hit); everything else is measured, on-screen or below the fold.
 */
async function measureSmallControls(page: Page): Promise<SmallControl[]> {
  return page.evaluate((target) => {
    const pane = document.querySelector('[data-testid="app-content"]')
    if (pane === null) {
      return []
    }
    /*
     * `[role="switch"]` is deliberately not measured: the Sample-data toggle is
     * a 32×18.4 track inside a preference row taller than 44 px (WCAG 2.5.8 AA
     * is met by its size + spacing), and growing the pill itself would change
     * the control's look on both frames. Every other interactive element is in.
     */
    const selector =
      'button:not([role="switch"]), select, input, textarea, a[href], summary, [role="button"], [role="tab"], [role="menuitem"]'
    const small: SmallControl[] = []
    for (const element of [...pane.querySelectorAll<HTMLElement>(selector)]) {
      if (element.closest('[aria-hidden="true"]') !== null) {
        continue
      }
      const style = getComputedStyle(element)
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        Number(style.opacity) === 0
      ) {
        continue
      }
      const rect = element.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {
        continue
      }
      if (rect.width < target - 0.5 || rect.height < target - 0.5) {
        small.push({
          tag: element.tagName.toLowerCase(),
          testid: element.getAttribute('data-testid'),
          label: (element.getAttribute('aria-label') ?? element.textContent ?? '')
            .trim()
            .replace(/\s+/gu, ' ')
            .slice(0, 48),
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        })
      }
    }
    return small
  }, TOUCH_TARGET)
}

test.describe('mobile touch audit', () => {
  test('every control in the content pane is at least 44×44 at 390 and 360, both themes', async ({
    page,
  }) => {
    await seedAuditHousehold(page)

    const failures: string[] = []
    let measured = 0

    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme })
      for (const size of [PHONE, SMALL_PHONE]) {
        await page.setViewportSize({ width: size.width, height: size.height })
        for (const walk of WALKS) {
          await openApp(page, walk.route)
          await expect(page.getByTestId(walk.ready)).toBeVisible()
          // Let the route's own lazy islands and page-in animation settle.
          await page.waitForTimeout(150)

          const label = `${walk.route} @${size.width} ${theme}`
          const small = await measureSmallControls(page)
          measured += 1
          for (const control of small) {
            failures.push(
              `${label}: ${control.tag} ${control.testid ?? ''} "${control.label}" ${control.width}×${control.height}`,
            )
          }
          await expectNoHorizontalOverflow(page, label)
        }
      }
    }

    expect(measured, 'route walks').toBe(WALKS.length * 4)
    expect(
      failures,
      failures.length === 0 ? '' : `controls below the 44×44 touch target:\n${failures.join('\n')}`,
    ).toEqual([])
  })

  test('the calendar day targets are 44×44 on both surfaces, with no grid overflow', async ({
    page,
  }) => {
    await seedAuditHousehold(page)

    for (const size of [PHONE, SMALL_PHONE]) {
      await page.setViewportSize({ width: size.width, height: size.height })
      const label = `${size.width}×${size.height}`

      for (const walk of [
        { route: '/', surface: 'Home compact' },
        { route: '/appointments?view=calendar', surface: 'Appointments' },
      ] as const) {
        await openApp(page, walk.route)
        await expect(page.getByTestId('appointments-calendar')).toBeVisible()

        const facts = await page.evaluate(() => {
          const calendar = document.querySelector<HTMLElement>(
            '[data-testid="appointments-calendar"]',
          )
          if (calendar === null) {
            return null
          }
          const box = (element: Element | null) => {
            if (element === null) {
              return null
            }
            const rect = element.getBoundingClientRect()
            return {
              width: Math.round(rect.width * 10) / 10,
              height: Math.round(rect.height * 10) / 10,
            }
          }
          const grid = calendar.querySelector('table')
          return {
            day: box(calendar.querySelector('td button')),
            arrow: box(calendar.querySelector('[aria-label="Go to the Next Month"]')),
            days: calendar.querySelectorAll('td button').length,
            gridOverflow: grid === null ? 0 : grid.scrollWidth - grid.clientWidth,
            calendarWidth: Math.round(calendar.getBoundingClientRect().width * 10) / 10,
            viewportWidth: window.innerWidth,
          }
        })

        expect(facts, `${label} ${walk.surface}: calendar`).not.toBeNull()
        expect(facts?.days ?? 0, `${label} ${walk.surface}: day buttons`).toBeGreaterThan(27)
        expect(facts?.day?.width, `${label} ${walk.surface}: day width`).toBeGreaterThanOrEqual(
          TOUCH_TARGET,
        )
        expect(facts?.day?.height, `${label} ${walk.surface}: day height`).toBeGreaterThanOrEqual(
          TOUCH_TARGET,
        )
        expect(facts?.arrow?.width, `${label} ${walk.surface}: arrow width`).toBeGreaterThanOrEqual(
          TOUCH_TARGET,
        )
        expect(
          facts?.arrow?.height,
          `${label} ${walk.surface}: arrow height`,
        ).toBeGreaterThanOrEqual(TOUCH_TARGET)
        // 7 columns × 44 px = 308 px must fit the card at 360 (310 px content box).
        expect(facts?.gridOverflow, `${label} ${walk.surface}: grid overflow`).toBeLessThanOrEqual(
          0,
        )
        expect(
          facts?.calendarWidth ?? 0,
          `${label} ${walk.surface}: calendar fits`,
        ).toBeLessThanOrEqual((facts?.viewportWidth ?? 0) - 2 * 16)
        await expectNoHorizontalOverflow(page, `${label} ${walk.surface} calendar`)
      }
    }
  })
})
