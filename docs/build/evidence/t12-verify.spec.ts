/**
 * TEMPORARY verification harness for task t12: owner-address migration (Dexie
 * v1 → v2) and legacy `?pet=` redirects. Run once, then archived under
 * docs/build/evidence/.
 *
 * The migration test opens a real v1-shaped IndexedDB database (Dexie v1 = IDB
 * version 10, seven stores, no `owner.address`) before the app boots, then lets
 * the shipped Dexie v2 upgrade run and checks the row and the UI.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { localDateISO, openApp, readStore, writeStore } from './support/app'
import { expect, test } from './support/fixtures'
import { petRow, seedHousehold, type SeedPet } from './support/household'

const SHOTS = path.resolve(process.cwd(), 'docs/build/shots')
const EVIDENCE = path.resolve(process.cwd(), 'docs/build/evidence')
mkdirSync(SHOTS, { recursive: true })
mkdirSync(EVIDENCE, { recursive: true })

const BELLA: SeedPet = {
  id: 'e2e-pet-bella',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  weightKg: 12.4,
}
const MISO: SeedPet = { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

const SEEDED_ADDRESS = '18 Rosario Street, Barangay Poblacion, Makati City 1210'
const V1_OWNER = {
  id: 'owner',
  name: 'Maria Santos',
  email: 'maria@example.com',
  phone: '+63 917 555 0100',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}
const V1_PET = {
  id: 'v1-pet-biscuit',
  ownerId: 'owner',
  name: 'Biscuit',
  species: 'Dog',
  breed: null,
  sex: 'female',
  dateOfBirth: '2022-04-12',
  weightKg: 12.4,
  microchip: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

/**
 * A real Dexie v1 database: IDB version 10, the seven stores and their indexes
 * exactly as `src/lib/db/db.ts` declared them before v2, one owner row with no
 * address and one pet row (so data loss would be visible).
 */
const V1_FIXTURE_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>v1 fixture</title></head>
<body>
<script>
(() => {
  const request = indexedDB.open('pet-health', 10)
  request.onupgradeneeded = () => {
    const db = request.result
    const owner = db.createObjectStore('owner', { keyPath: 'id' })
    const pet = db.createObjectStore('pet', { keyPath: 'id' })
    pet.createIndex('microchip', 'microchip', { unique: true })
    pet.createIndex('name', 'name')
    const journal = db.createObjectStore('journal_entry', { keyPath: 'id' })
    journal.createIndex('petId', 'petId')
    journal.createIndex('occurredAt', 'occurredAt')
    journal.createIndex('[petId+occurredAt]', ['petId', 'occurredAt'])
    const record = db.createObjectStore('health_record', { keyPath: 'id' })
    record.createIndex('petId', 'petId')
    record.createIndex('recordedOn', 'recordedOn')
    record.createIndex('[petId+recordedOn]', ['petId', 'recordedOn'])
    const vaccination = db.createObjectStore('vaccination', { keyPath: 'id' })
    vaccination.createIndex('petId', 'petId')
    vaccination.createIndex('nextDueDate', 'nextDueDate')
    vaccination.createIndex('vaccinationDate', 'vaccinationDate')
    vaccination.createIndex('[petId+vaccinationDate]', ['petId', 'vaccinationDate'])
    const appointment = db.createObjectStore('appointment', { keyPath: 'id' })
    appointment.createIndex('petId', 'petId')
    appointment.createIndex('scheduledAt', 'scheduledAt')
    appointment.createIndex('status', 'status')
    appointment.createIndex('[status+scheduledAt]', ['status', 'scheduledAt'])
    const vaccineType = db.createObjectStore('vaccine_type', { keyPath: 'id' })
    vaccineType.createIndex('name', 'name', { unique: true })
    vaccineType.createIndex('sortOrder', 'sortOrder')
    owner.add(${JSON.stringify(V1_OWNER)})
    pet.add(${JSON.stringify(V1_PET)})
  }
  request.onerror = () => {
    document.title = 'fixture error: ' + (request.error && request.error.message)
  }
  request.onsuccess = () => {
    request.result.close()
    location.replace('/')
  }
})()
</script>
</body></html>`

async function seedDemo(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByTestId('first-run')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('first-run-sample').click()
  await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('[data-testid^="sidebar-pet-"]')).toHaveCount(6)
  await expect(page.locator('[data-testid^="toast-"]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.getByTestId('dashboard-counters')).toBeVisible({ timeout: 10_000 })
}

async function storeTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((value) => {
    window.localStorage.setItem('pet-health.theme.v1', value)
  }, theme)
}

async function shot(page: Page, name: string): Promise<void> {
  await page.mouse.move(720, 560)
  await page.waitForTimeout(250)
  await page.screenshot({ path: path.join(SHOTS, name), animations: 'disabled' })
}

interface StoredOwner {
  id: string
  name: string
  email: string
  phone: string
  address?: string
  createdAt: string
  updatedAt: string
}

test.describe('@t12 migration: Dexie v1 → v2 owner address', () => {
  test('a real v1 database upgrades on boot: owner and pet survive, address backfilled', async ({
    page,
  }) => {
    let servedFixture = false
    await page.route('**/*', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (!servedFixture && request.isNavigationRequest() && url.pathname === '/') {
        servedFixture = true
        await route.fulfill({ status: 200, contentType: 'text/html', body: V1_FIXTURE_HTML })
        return
      }
      await route.continue()
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('page-title')).toBeVisible()
    await expect(page.getByTestId('first-run')).toHaveCount(0)

    // The shipped upgrade ran: the DB is now at Dexie v2 (IDB version 20).
    const version = await page.evaluate(async () => {
      const databases = await indexedDB.databases()
      return databases.find((database) => database.name === 'pet-health')?.version ?? null
    })
    expect(version, 'Dexie v2 → IDB version 20').toBe(20)

    const owners = await readStore<StoredOwner>(page, 'owner')
    const owner = owners[0]
    expect(owner).toBeDefined()
    expect(owner).toMatchObject({
      id: 'owner',
      name: V1_OWNER.name,
      email: V1_OWNER.email,
      phone: V1_OWNER.phone,
      address: '',
      createdAt: V1_OWNER.createdAt,
      updatedAt: V1_OWNER.updatedAt,
    })

    // No row loss: the v1 pet is still there and the app uses it.
    const pets = await readStore<{ id: string; name: string }>(page, 'pet')
    expect(pets.map((pet) => pet.id)).toContain(V1_PET.id)
    await expect(page.getByTestId(`sidebar-pet-${V1_PET.id}`)).toBeVisible()
    await expect(page.getByTestId('dashboard-greeting')).toContainText('Maria')

    // The new field is exposed as an empty, addable Profile field.
    await page.goto('/profile')
    await expect(page.getByTestId('profile-owner-name')).toHaveText(V1_OWNER.name)
    await expect(page.getByTestId('profile-owner-address')).toHaveText('Add an address')
    await shot(page, 'petlog-t12-migration-profile-1440.png')

    writeFileSync(
      path.join(EVIDENCE, 'verify-t12-migration.json'),
      `${JSON.stringify({ version, owner, petIds: pets.map((pet) => pet.id), fixture: 'IDB v10 / Dexie v1 shape' }, null, 2)}\n`,
    )
  })
})

test.describe('@t12 address round-trip', () => {
  test('address saves, survives reload, clears to empty, and name-only edits keep it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)

    await page.goto('/profile')
    await expect(page.getByTestId('profile-owner-address')).toHaveText(SEEDED_ADDRESS)
    await shot(page, 'petlog-t12-profile-card-1440-light.png')

    // Light form with the seeded address.
    await page.getByTestId('profile-owner-edit').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByTestId('profile-owner-address')).toHaveValue(SEEDED_ADDRESS)
    await shot(page, 'petlog-t12-profile-form-1440-light.png')

    // Change it and save.
    const typed = '221B Baker Street, Marylebone, London NW1 6XE'
    await dialog.getByTestId('profile-owner-address').fill(typed)
    await dialog.getByTestId('profile-owner-save').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByTestId('profile-owner-address')).toHaveText(typed)
    const afterSave = (await readStore<StoredOwner>(page, 'owner'))[0]
    expect(afterSave?.address).toBe(typed)

    // Survives a reload (the row is the source of truth).
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('profile-owner-address')).toHaveText(typed)
    expect((await readStore<StoredOwner>(page, 'owner'))[0]?.address).toBe(typed)

    // Dark form still shows the stored address.
    await storeTheme(page, 'dark')
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.getByTestId('profile-owner-edit').click()
    await expect(dialog.getByTestId('profile-owner-address')).toHaveValue(typed)
    await shot(page, 'petlog-t12-profile-form-1440-dark.png')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    // Emptying it is accepted and stays empty.
    await storeTheme(page, 'light')
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await page.getByTestId('profile-owner-edit').click()
    await dialog.getByTestId('profile-owner-address').fill('')
    await dialog.getByTestId('profile-owner-save').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByTestId('profile-owner-address')).toHaveText('Add an address')
    expect((await readStore<StoredOwner>(page, 'owner'))[0]?.address).toBe('')
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('profile-owner-address')).toHaveText('Add an address')

    // A name-only edit keeps the stored address.
    await page.getByTestId('profile-owner-edit').click()
    await dialog.getByTestId('profile-owner-address').fill('1 Test Lane')
    await dialog.getByTestId('profile-owner-save').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByTestId('profile-owner-edit').click()
    await dialog.getByTestId('profile-owner-name').fill('Daniel A. Ludwig')
    await dialog.getByTestId('profile-owner-save').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const kept = (await readStore<StoredOwner>(page, 'owner'))[0]
    expect(kept).toMatchObject({ name: 'Daniel A. Ludwig', address: '1 Test Lane' })

    writeFileSync(
      path.join(EVIDENCE, 'verify-t12-address.json'),
      `${JSON.stringify(
        {
          seededAddress: SEEDED_ADDRESS,
          afterSave: afterSave?.address,
          afterClear: '',
          afterNameOnlyEdit: kept,
        },
        null,
        2,
      )}\n`,
    )
  })
})

test.describe('@t12 legacy redirects', () => {
  test('each ?pet= link lands on the scoped path with the URL replaced', async ({ page }) => {
    await seedHousehold(page, {
      pets: [BELLA, MISO],
      ownerAddress: '12 Route Lane',
      vaccinations: [
        {
          id: 'e2e-dose-rabies',
          petId: BELLA.id,
          vaccineName: 'Rabies',
          vaccineTypeId: 'vaccine-rabies',
          vaccinationDate: localDateISO(-400),
          nextDueDate: localDateISO(20),
        },
      ],
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await openApp(page, '/')
    const historyBefore = await page.evaluate(() => window.history.length)

    const sections = [
      ['appointments', 'pet-section-appointments'],
      ['vaccinations', 'pet-section-vaccinations'],
      ['records', 'pet-section-records'],
      ['journal', 'pet-section-journal'],
    ] as const
    for (const [section, testId] of sections) {
      await page.goto(`/${section}?pet=${BELLA.id}`)
      await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}/${section}$`))
      expect(new URL(page.url()).search, `${section}: ?pet= is gone`).toBe('')
      await expect(page.getByTestId('page-title')).toHaveText(BELLA.name)
      await expect(page.getByTestId(testId)).toBeVisible()
      await expect(page.getByTestId('not-found')).toHaveCount(0)
    }
    const historyAfter = await page.evaluate(() => window.history.length)
    expect(historyAfter, 'each redirect replaced its history entry').toBe(
      historyBefore + sections.length,
    )

    // Trailing-slash legacy URLs (hand-typed / old bookmarks) redirect too.
    for (const [section] of sections) {
      await page.goto(`/${section}/?pet=${BELLA.id}`)
      await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}/${section}$`))
      expect(new URL(page.url()).search).toBe('')
    }

    // Back from a redirected page skips the dead URL entirely.
    await page.goto('/pets')
    await expect(page.getByTestId('page-title')).toHaveText('All pets')
    await page.goto(`/appointments?pet=${BELLA.id}`)
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}/appointments$`))
    await page.goBack()
    await expect(page).toHaveURL((url) => url.pathname === '/pets')

    // A plain legacy link lands on that pet's Vaccinations, URL replaced.
    await page.goto(`/vaccinations?pet=${BELLA.id}`)
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}/vaccinations$`))
    await expect(page.getByTestId('page-title')).toHaveText(BELLA.name)
    await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()
    await shot(page, 'petlog-t12-redirect-vaccinations-1440.png')

    // The link's other filters survive; only the retired pet scope is dropped.
    await page.goto(`/vaccinations?pet=${BELLA.id}&status=overdue&sort=pet&dir=desc`)
    await expect(page).toHaveURL(
      new RegExp(`/pets/${BELLA.id}/vaccinations\\?status=overdue&sort=pet&dir=desc$`),
    )
    await expect(page.getByTestId('page-title')).toHaveText(BELLA.name)
    await expect(page.getByTestId('pet-section-vaccinations')).toBeVisible()

    // All pets?pet=<id> opens the pet overview.
    await page.goto(`/pets?pet=${BELLA.id}`)
    await expect(page).toHaveURL(new RegExp(`/pets/${BELLA.id}$`))
    await expect(page.getByTestId('page-title')).toHaveText(BELLA.name)
    await expect(page.getByTestId('pet-detail')).toBeVisible()

    writeFileSync(
      path.join(EVIDENCE, 'verify-t12-redirects.json'),
      `${JSON.stringify({ historyBefore, historyAfter, sections: sections.map(([key]) => key) }, null, 2)}\n`,
    )
  })

  test('an unknown pet id lands on the household view with a visible notice, never a 404', async ({
    page,
  }) => {
    await seedHousehold(page, { pets: [BELLA] })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/records?pet=demo-pet-that-left')

    await expect(page).toHaveURL(/\/records\?petNotice=demo-pet-that-left$/)
    await expect(page.getByTestId('page-title')).toHaveText('Health Records')
    const notice = page.getByTestId('legacy-pet-notice')
    await expect(notice).toBeVisible()
    await expect(notice).toHaveAttribute('role', 'status')
    await expect(notice).toContainText('no longer matches a pet in this household')
    await expect(notice).toContainText('Showing every pet instead')
    await expect(page.getByTestId('not-found')).toHaveCount(0)
    await shot(page, 'petlog-t12-unknown-notice-1440-light.png')

    // Dark chrome shows the same notice.
    await storeTheme(page, 'dark')
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await expect(page.getByTestId('legacy-pet-notice')).toBeVisible()
    await shot(page, 'petlog-t12-unknown-notice-1440-dark.png')

    // Navigating to a plain household URL drops the notice.
    await page.goto('/records')
    await expect(page.getByTestId('legacy-pet-notice')).toHaveCount(0)
    await expect(page.getByTestId('page-title')).toHaveText('Health Records')

    // All pets behaves the same way.
    await page.goto('/pets?pet=demo-pet-that-left')
    await expect(page).toHaveURL(/\/pets\?petNotice=demo-pet-that-left$/)
    await expect(page.getByTestId('page-title')).toHaveText('All pets')
    await expect(page.getByTestId('legacy-pet-notice')).toBeVisible()
  })
})

test.describe('@t12 demo persona restore', () => {
  test('clearing a demo-only household returns to first run; re-seeding restores Daniel + address, and user edits win', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDemo(page)
    await page.goto('/profile')
    await expect(page.getByTestId('profile-owner-name')).toHaveText('Daniel Ludwig')
    await expect(page.getByTestId('profile-owner-address')).toHaveText(SEEDED_ADDRESS)

    // Demo-only household: clearing the sample restores the placeholder owner,
    // which (no pets + unnamed) is exactly the first-run state.
    const toggle = page.getByTestId('settings-sample-toggle')
    await expect(toggle).toBeChecked()
    await toggle.click()
    await expect(toggle).not.toBeChecked()
    await expect
      .poll(async () => (await readStore<StoredOwner>(page, 'owner'))[0]?.name)
      .toBe('My household')
    const cleared = (await readStore<StoredOwner>(page, 'owner'))[0]
    expect(cleared).toMatchObject({ name: 'My household', email: '', phone: '', address: '' })
    await expect
      .poll(async () => (await readStore<{ id: string }>(page, 'pet')).length)
      .toBe(0)
    await expect(page.getByTestId('first-run')).toBeVisible()
    await shot(page, 'petlog-t12-persona-cleared-1440.png')

    // The first-run sample shortcut seeds the persona back with the address.
    await page.getByTestId('first-run-sample').click()
    await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('[data-testid^="toast-"]')).toHaveCount(0, { timeout: 10_000 })
    await expect
      .poll(async () => (await readStore<StoredOwner>(page, 'owner'))[0]?.name)
      .toBe('Daniel Ludwig')
    const seededAgain = (await readStore<StoredOwner>(page, 'owner'))[0]
    expect(seededAgain).toMatchObject({
      name: 'Daniel Ludwig',
      email: 'daniel.ludwig@example.com',
      phone: '+63 917 555 0142',
      address: SEEDED_ADDRESS,
    })
    await expect
      .poll(async () => (await readStore<{ id: string }>(page, 'pet')).length)
      .toBe(6)
    await page.goto('/profile')
    await expect(page.getByTestId('profile-owner-address')).toHaveText(SEEDED_ADDRESS)
    await shot(page, 'petlog-t12-persona-restored-1440.png')

    // A household that also has a user pet keeps the shell after clearing:
    // placeholder owner, user pet intact, no takeover.
    const userPet = petRow({ id: 'user-pet-rex', name: 'Rex', species: 'Dog', weightKg: 9.1 })
    await writeStore(page, 'pet', [userPet])
    await page.reload()
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect(page.getByTestId('sidebar-pet-user-pet-rex')).toBeVisible()
    const toggleAgain = page.getByTestId('settings-sample-toggle')
    await page.goto('/profile')
    await toggleAgain.click()
    await expect(toggleAgain).not.toBeChecked()
    await expect
      .poll(async () => (await readStore<StoredOwner>(page, 'owner'))[0]?.name)
      .toBe('My household')
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await expect
      .poll(async () => (await readStore<{ id: string }>(page, 'pet')).map((pet) => pet.id))
      .toEqual(['user-pet-rex'])
    await expect(page.getByTestId('profile-owner-address')).toHaveText('Add an address')

    // Re-enabling re-seeds Daniel + address beside the user pet.
    await toggleAgain.click()
    await expect(toggleAgain).toBeChecked()
    await expect
      .poll(async () => (await readStore<StoredOwner>(page, 'owner'))[0]?.name)
      .toBe('Daniel Ludwig')
    const restored = (await readStore<StoredOwner>(page, 'owner'))[0]
    expect(restored).toMatchObject({ address: SEEDED_ADDRESS })

    // A user-typed owner is never overwritten by clearing the sample.
    await page.getByTestId('profile-owner-edit').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByTestId('profile-owner-name').fill('Dana Ludwig')
    await dialog.getByTestId('profile-owner-address').fill('99 Custom Road')
    await dialog.getByTestId('profile-owner-save').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await toggleAgain.click()
    await expect(toggleAgain).not.toBeChecked()
    await expect
      .poll(async () => (await readStore<StoredOwner>(page, 'owner'))[0]?.name)
      .toBe('Dana Ludwig')
    const kept = (await readStore<StoredOwner>(page, 'owner'))[0]
    expect(kept).toMatchObject({ name: 'Dana Ludwig', address: '99 Custom Road' })

    writeFileSync(
      path.join(EVIDENCE, 'verify-t12-persona.json'),
      `${JSON.stringify({ cleared, seededAgain, restored, kept }, null, 2)}\n`,
    )
  })
})
