/**
 * MERGE-01 regression: custom `text-*` size tokens must survive `cn()`.
 *
 * tailwind-merge reads `text-caption`/`text-small` as *colours*, so a single
 * `cn()` call that also carries a colour silently drops the size. The Vitest
 * guard (src/lib/__tests__/class-merge-guard.test.ts) keeps the source shape
 * out; this spec proves the rendered result — the size token applies AND the
 * colour is still there — on every surface that regressed, in both themes.
 */
import { expect, test } from '@playwright/test'

import { localDateISO, openApp } from './support/app'
import {
  seedHousehold,
  type SeedHealthRecord,
  type SeedJournalEntry,
  type SeedPet,
  type SeedVaccination,
} from './support/household'

const BELLA: SeedPet = {
  id: 'e2e-pet-typography',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  weightKg: 8.1,
}
const MISO: SeedPet = { id: 'e2e-pet-typography-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

const DOSES: SeedVaccination[] = [
  {
    id: 'e2e-dose-typography-rabies',
    petId: BELLA.id,
    vaccineName: 'Rabies',
    vaccineTypeId: 'vaccine-rabies',
    vaccinationDate: localDateISO(-730),
    nextDueDate: localDateISO(-35),
  },
]
const RECORD: SeedHealthRecord = {
  id: 'e2e-record-typography-1',
  petId: BELLA.id,
  recordedOn: localDateISO(-3),
  condition: 'Ear infection',
  diagnosis: 'Otitis externa',
}
const NOTES: SeedJournalEntry[] = [
  {
    id: 'e2e-note-typography-1',
    petId: BELLA.id,
    kind: 'walk',
    occurredAt: new Date().toISOString(),
    note: 'Morning park loop',
  },
]

async function styleOf(
  page: import('@playwright/test').Page,
  selector: string,
): Promise<{ fontSize: string; className: string }> {
  return page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element)
      return { fontSize: style.fontSize, className: element.className }
    })
}

test('custom size tokens render at their designed size in both themes (MERGE-01)', async ({
  page,
}) => {
  await seedHousehold(page, {
    pets: [BELLA, MISO],
    vaccinations: DOSES,
    records: [RECORD],
    journal: NOTES,
  })

  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await openApp(page)
    await expect(page.getByTestId(`sidebar-pet-${BELLA.id}`)).toBeVisible()
    await expect(page.locator('[data-testid^="attention-row-"]').first()).toBeVisible()

    // Sidebar status line: 12px beside the 14.5px pet name, still muted.
    const status = await styleOf(
      page,
      `[data-testid="sidebar-pet-${BELLA.id}"] > span:last-child > span:last-child`,
    )
    expect(status.fontSize, `${theme}: sidebar status line`).toBe('12px')
    expect(status.className).toContain('text-caption')
    expect(status.className).toContain('text-muted-foreground')

    // Add pet: 13px.
    const addPet = await styleOf(page, '[data-testid="sidebar-add-pet"] span')
    expect(addPet.fontSize, `${theme}: Add pet`).toBe('13px')
    expect(addPet.className).toContain('text-small')

    // Attention detail: 12px, status colour still applied.
    const attention = await styleOf(
      page,
      '[data-testid^="attention-row-"] > span:nth-child(2) > span:nth-child(2)',
    )
    expect(attention.fontSize, `${theme}: attention detail`).toBe('12px')
    expect(attention.className).toContain('text-caption')
    expect(attention.className).toMatch(/text-status-(overdue|due-soon)/)

    // The KPI strip is untouched: its 40px value token still applies.
    const kpi = await styleOf(page, '[data-testid="counter-pets-value"]')
    expect(kpi.fontSize, `${theme}: KPI value`).toBe('40px')

    // Records table data cells: 13px text, muted colour kept.
    await page.goto(`/pets/${BELLA.id}/records`)
    await expect(page.locator('[data-testid^="record-row-"]').first()).toBeVisible()
    const date = await styleOf(page, '[data-testid^="record-row-"] td:first-child span')
    expect(date.fontSize, `${theme}: records date cell`).toBe('13px')
    expect(date.className).toContain('text-small')
    const dateCell = await styleOf(page, '[data-testid^="record-row-"] td:first-child')
    expect(dateCell.className).toContain('text-muted-foreground')

    // Journal filter chips: 13px, their active/rest colour still applied.
    await page.goto('/journal')
    await expect(page.locator('button[aria-pressed]').first()).toBeVisible()
    const chip = await styleOf(page, 'button[aria-pressed]')
    expect(chip.fontSize, `${theme}: journal filter chip`).toBe('13px')
    expect(chip.className).toContain('text-small')
    expect(chip.className).toMatch(/text-(foreground|muted-foreground)/)
  }
})

test('the sidebar empty state keeps its caption size', async ({ page }) => {
  await seedHousehold(page, { pets: [] })
  await openApp(page, '/profile')

  const empty = await styleOf(page, '[data-testid="sidebar-pets-empty"] span')
  expect(empty.fontSize, 'sidebar empty state').toBe('12px')
  expect(empty.className).toContain('text-caption')
})
