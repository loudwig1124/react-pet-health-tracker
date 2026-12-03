import { render, screen, waitFor, within } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import { appRoutes } from '@/app/router'
import { appendHealthRecord } from '@/lib/db/repositories/health-records'
import { createJournalEntry } from '@/lib/db/repositories/journal'
import { saveOwner } from '@/lib/db/repositories/owners'
import { createPet } from '@/lib/db/repositories/pets'
import { appendVaccination } from '@/lib/db/repositories/vaccinations'
import { VACCINE_TYPE_IDS } from '@/lib/db/seed/catalog'
import { addDays } from '@/lib/rules/calendar'
import type { Pet } from '@/lib/rules/types'
import { localToday } from '@/lib/schedule/format'
import { resetDatabaseForTests } from '@/test/db-utils'

function renderApp(initialPath: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialPath] })
  render(<RouterProvider router={router} />)
  return router
}

/**
 * The heading contract (plan 09 §Heading ownership): every route owns exactly
 * one `h1`, it is the `page-title` test id, and the band no longer renders one.
 * Section pages show it; the routes without a visible heading keep it sr-only.
 */
async function expectOwnedHeading(text: string, { srOnly }: { srOnly: boolean }) {
  await screen.findByTestId('page-title')
  await waitFor(() => expect(screen.getByTestId('page-title')).toHaveTextContent(text))
  const title = screen.getByTestId('page-title')
  expect(title.tagName).toBe('H1')
  expect(title).toHaveTextContent(text)
  // Exactly one h1 on the route — two is a defect, not a warning.
  expect(document.querySelectorAll('h1')).toHaveLength(1)
  const header = screen.getByTestId('app-header')
  expect(header.contains(title), 'the band owns no heading').toBe(false)
  expect(screen.getByTestId('app-scroll').contains(title), 'the route owns the heading').toBe(true)
  expect(title.className.includes('sr-only')).toBe(srOnly)
  return title
}

const SECTION_ROUTES = [
  ['/appointments', 'Appointments', 'appointments-count'],
  ['/vaccinations', 'Vaccinations', 'vaccinations-count'],
  ['/records', 'Health Records', 'records-count'],
  ['/journal', 'Journal', 'journal-count'],
] as const

describe('V1 page head — section routes', () => {
  beforeEach(async () => {
    window.innerWidth = 1440
    window.localStorage.clear()
    await resetDatabaseForTests()
    await saveOwner({ name: 'Test Owner', email: '', phone: '', address: '' })
  })

  it.each(SECTION_ROUTES)(
    '%s renders a visible h1, one meta line and the count in it',
    async (path, label, countId) => {
      renderApp(path)
      await expectOwnedHeading(label, { srOnly: false })

      const meta = await screen.findByTestId('page-meta')
      expect(meta.tagName).toBe('P')
      expect(meta.className).toContain('text-small')
      expect(meta.className).toContain('text-muted-foreground')
      // The meta states scope + amount only: the h1 already says the section.
      expect(meta).not.toHaveTextContent(label)
      // The count moved out of the secondary row and into the meta line.
      expect(within(meta).getByTestId(countId)).toBeInTheDocument()
      // The head keeps the page's primary action on the right.
      expect(screen.getByTestId('page-actions')).toBeInTheDocument()
    },
  )

  it.each(SECTION_ROUTES)(
    '%s secondary row survives with no count fragment floating right',
    async (path, _label, countId) => {
      renderApp(path)
      await screen.findByTestId('page-meta')

      const count = screen.getByTestId(countId)
      const secondary = screen.queryByTestId('journal-toolbar')
      if (secondary !== null) {
        expect(secondary.contains(count)).toBe(false)
      }
      // There is exactly one count node on the page and it is the meta's.
      expect(document.querySelectorAll(`[data-testid="${countId}"]`)).toHaveLength(1)
    },
  )

  it('renders the meta strings from plan 09 §Meta in the empty household', async () => {
    const { unmount } = render(
      <RouterProvider
        router={createMemoryRouter(appRoutes, { initialEntries: ['/vaccinations'] })}
      />,
    )
    expect(await screen.findByTestId('page-meta')).toHaveTextContent(/^0 doses$/u)
    unmount()

    renderApp('/appointments')
    expect(await screen.findByTestId('page-meta')).toHaveTextContent(/^0 visits$/u)
  })

  it('keeps the count out of the records search card and the journal toolbar', async () => {
    const pet = await createPet({
      name: 'Bella',
      species: 'Dog',
      breed: null,
      sex: 'female',
      dateOfBirth: '2022-01-01',
      weightKg: 12.4,
      microchip: null,
    })
    await appendHealthRecord({
      petId: pet.id,
      recordedOn: localToday(),
      condition: 'Ear infection',
      diagnosis: 'Otitis externa',
      treatment: null,
      prescribedMedication: null,
      vetName: null,
    })
    await createJournalEntry({
      petId: pet.id,
      kind: 'walk',
      occurredAt: new Date().toISOString(),
      note: 'Morning loop',
      durationMinutes: 30,
    })

    const recordsRouter = createMemoryRouter(appRoutes, { initialEntries: ['/records'] })
    const records = render(<RouterProvider router={recordsRouter} />)
    const recordsMeta = await screen.findByTestId('page-meta')
    expect(within(recordsMeta).getByTestId('records-count')).toHaveTextContent('1 note · 1 pet')
    records.unmount()

    renderApp('/journal')
    const journalMeta = await screen.findByTestId('page-meta')
    expect(within(journalMeta).getByTestId('journal-count')).toHaveTextContent('1 entry')
  })

  it.each(SECTION_ROUTES)(
    '%s keeps its meta line free of the pet name on a pet-scoped route',
    async (path, label, countId) => {
      const pet = await createPet({
        name: 'Bella',
        species: 'Dog',
        breed: null,
        sex: 'female',
        dateOfBirth: '2022-01-01',
        weightKg: 12.4,
        microchip: null,
      })
      renderApp(`/pets/${pet.id}${path}`)
      await expectOwnedHeading(label, { srOnly: false })
      const meta = await screen.findByTestId('page-meta')
      expect(meta).not.toHaveTextContent('Bella')
      expect(meta).not.toHaveTextContent(label)
      expect(within(meta).getByTestId(countId)).toBeInTheDocument()
    },
  )
})

describe('V1 page head — a scoped dose table describes the pet without repeating it', () => {
  beforeEach(async () => {
    window.innerWidth = 1440
    window.localStorage.clear()
    await resetDatabaseForTests()
    await saveOwner({ name: 'Test Owner', email: '', phone: '', address: '' })
  })

  it('shows amount + overdue from the scoped data, never the pet or section name', async () => {
    const pet = await createPet({
      name: 'Bella',
      species: 'Dog',
      breed: null,
      sex: 'female',
      dateOfBirth: '2022-01-01',
      weightKg: 12.4,
      microchip: null,
    })
    const today = localToday()
    await appendVaccination(
      {
        petId: pet.id,
        vaccineTypeId: VACCINE_TYPE_IDS.rabies,
        vaccineName: 'Rabies',
        vaccinationDate: addDays(today, -400),
        nextDueDate: addDays(today, -10),
        vetName: null,
      },
      new Date(Date.now() - 86_400_000),
    )

    renderApp(`/pets/${pet.id}/vaccinations`)
    const meta = await screen.findByTestId('page-meta')
    expect(meta).toHaveTextContent(/^1 dose · 1 overdue$/u)
    expect(within(meta).getByTestId('vaccinations-count')).toBeInTheDocument()
  })
})

describe('V1 page head — routes without a visible heading keep their old strings', () => {
  let bella: Pet

  beforeEach(async () => {
    window.innerWidth = 1440
    window.localStorage.clear()
    await resetDatabaseForTests()
    await saveOwner({ name: 'Test Owner', email: '', phone: '', address: '' })
    bella = await createPet({
      name: 'Bella',
      species: 'Dog',
      breed: null,
      sex: 'female',
      dateOfBirth: '2022-01-01',
      weightKg: 12.4,
      microchip: null,
    })
  })

  it('Home owns a sr-only h1 in the content', async () => {
    renderApp('/')
    await expectOwnedHeading('Home', { srOnly: true })
    expect(screen.queryByTestId('page-head')).not.toBeInTheDocument()
  })

  it('All pets owns a sr-only h1 and keeps the meta-only toolbar', async () => {
    renderApp('/pets')
    await expectOwnedHeading('All pets', { srOnly: true })
    expect(screen.getByTestId('page-toolbar')).toBeInTheDocument()
    expect(screen.queryByTestId('page-head')).not.toBeInTheDocument()
  })

  it('Profile owns a sr-only h1 and keeps the meta-only toolbar', async () => {
    renderApp('/profile')
    await expectOwnedHeading('Profile', { srOnly: true })
    expect(await screen.findByTestId('page-toolbar')).toBeInTheDocument()
    expect(screen.queryByTestId('page-head')).not.toBeInTheDocument()
  })

  it('not-found owns a sr-only h1', async () => {
    renderApp('/settings')
    await expectOwnedHeading('Page not found', { srOnly: true })
  })

  it('the pet home owns a sr-only h1 carrying the pet name', async () => {
    renderApp(`/pets/${bella.id}`)
    await expectOwnedHeading('Bella', { srOnly: true })
    expect(screen.getByTestId('pet-name')).toHaveTextContent('Bella')
  })

  it('a missing pet home owns the Pet not found h1', async () => {
    renderApp('/pets/deleted-pet')
    await screen.findByTestId('pet-not-found')
    await expectOwnedHeading('Pet not found', { srOnly: true })
  })

  it('a missing scoped section owns the Pet not found h1', async () => {
    renderApp('/pets/deleted-pet/vaccinations')
    await screen.findByTestId('pet-section-missing')
    await expectOwnedHeading('Pet not found', { srOnly: true })
  })
})
