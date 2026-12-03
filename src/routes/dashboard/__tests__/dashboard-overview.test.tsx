import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAppointment } from '@/lib/db/repositories/appointments'
import { createJournalEntry } from '@/lib/db/repositories/journal'
import { saveOwner } from '@/lib/db/repositories/owners'
import { createPet } from '@/lib/db/repositories/pets'
import { appendVaccination } from '@/lib/db/repositories/vaccinations'
import { addDays, todayKey } from '@/lib/rules/calendar'
import { DashboardPage } from '@/routes/dashboard/DashboardPage'
import { resetDatabaseForTests } from '@/test/db-utils'

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

// A frozen local clock: these tests seed appointments a couple of hours apart
// and assert they land on one day. With the real clock, a run after ~22:00
// pushes the second visit past midnight and the grouping silently changes.
const FROZEN_NOW = new Date('2026-11-26T09:00:00')

const NOW = FROZEN_NOW
const TODAY = todayKey(NOW)

/** A local wall-clock instant, stored the way the journal repository stores it. */
function localInstant(year: number, month: number, day: number, hour = 10): string {
  return new Date(year, month - 1, day, hour, 0, 0, 0).toISOString()
}

interface SeededAttention {
  attentionBella: string
  attentionMiso: string
  bellaId: string
  misoId: string
}

async function seedHousehold(): Promise<SeededAttention> {
  await saveOwner({ name: 'Daniel Reyes', email: '', phone: '', address: '' })
  const bella = await createPet({
    name: 'Bella',
    species: 'Dog',
    breed: 'Golden Retriever mix',
    sex: 'female',
    dateOfBirth: '2022-01-01',
    weightKg: 12.4,
    microchip: null,
  })
  const miso = await createPet({
    name: 'Miso',
    species: 'Cat',
    breed: null,
    sex: 'unknown',
    dateOfBirth: '2023-01-01',
    weightKg: 4.2,
    microchip: null,
  })

  // Bella: current dose 35 days overdue.
  const bellaDose = await appendVaccination({
    petId: bella.id,
    vaccineTypeId: null,
    vaccineName: 'Rabies',
    vaccinationDate: addDays(TODAY, -400),
    nextDueDate: addDays(TODAY, -35),
    vetName: null,
  })
  // Miso: due in 10 days (inside the default 30-day window).
  const misoDose = await appendVaccination({
    petId: miso.id,
    vaccineTypeId: null,
    vaccineName: 'FeLV',
    vaccinationDate: addDays(TODAY, -355),
    nextDueDate: addDays(TODAY, 10),
    vetName: null,
  })

  await createAppointment(
    {
      petId: bella.id,
      clinicName: 'Paws & Claws',
      purpose: 'Annual wellness check',
      scheduledAt: new Date(NOW.getTime() + 3_600_000).toISOString(),
    },
    NOW,
  )
  await createAppointment(
    {
      petId: miso.id,
      clinicName: 'Paws & Claws',
      purpose: 'Dental cleaning',
      scheduledAt: new Date(NOW.getTime() + 7_200_000).toISOString(),
    },
    NOW,
  )

  await createJournalEntry(
    {
      petId: bella.id,
      kind: 'walk',
      occurredAt: NOW.toISOString(),
      note: 'Evening walk',
      durationMinutes: 30,
    },
    NOW,
  )
  await createJournalEntry(
    {
      petId: miso.id,
      kind: 'note',
      occurredAt: NOW.toISOString(),
      note: 'Slept all day',
      durationMinutes: null,
    },
    NOW,
  )

  return {
    attentionBella: bellaDose.id,
    attentionMiso: misoDose.id,
    bellaId: bella.id,
    misoId: miso.id,
  }
}

describe('F1 dashboard overview (05 F1, 06 M5)', () => {
  beforeAll(() => {
    // Fake only the Date constructor: fake timers would stall
    // fake-indexeddb's transaction scheduling.
    vi.useFakeTimers({ toFake: ['Date'], now: FROZEN_NOW })
  })
  afterAll(() => {
    vi.useRealTimers()
  })

  beforeEach(async () => {
    window.innerWidth = 1440
    window.localStorage.clear()
    await resetDatabaseForTests()
  })

  it('renders the four counters from the shared R1/R4 rules, with drill-down links', async () => {
    await seedHousehold()
    renderDashboard()

    const counters = await screen.findByTestId('dashboard-counters')
    expect(counters).toBeInTheDocument()

    const petsCounter = within(counters).getByTestId('counter-pets')
    const overdueCounter = within(counters).getByTestId('counter-overdue')
    const dueSoonCounter = within(counters).getByTestId('counter-due-soon')
    const visitsCounter = within(counters).getByTestId('counter-visits')

    expect(petsCounter).toHaveAttribute('data-count', '2')
    expect(petsCounter).toHaveAttribute('aria-label', '2 pets')
    expect(overdueCounter).toHaveAttribute('data-count', '1')
    expect(overdueCounter).toHaveAttribute('href', '/vaccinations?status=overdue')
    expect(overdueCounter).toHaveAttribute('aria-label', '1 overdue')
    expect(dueSoonCounter).toHaveAttribute('data-count', '1')
    expect(dueSoonCounter).toHaveAttribute('href', '/vaccinations?status=due_soon')
    expect(visitsCounter).toHaveAttribute('data-count', '2')
    expect(visitsCounter).toHaveAttribute('href', '/appointments?status=upcoming')

    // Number Ticker exposes the final value so the value is never motion-only.
    expect(within(petsCounter).getByTestId('counter-pets-value')).toHaveAttribute('data-value', '2')
    expect(overdueCounter).toHaveTextContent(/overdue/i)
  })

  it('draws the six-month due forecast from the doses the counters already read', async () => {
    await seedHousehold()
    renderDashboard()

    const forecast = await screen.findByTestId('due-forecast')
    // Bella is 35 days overdue; Miso is due in 10 days, which is December.
    expect(within(forecast).getByTestId('forecast-bar-overdue')).toHaveAttribute('data-value', '1')
    expect(within(forecast).getByTestId('forecast-bar-2026-11')).toHaveAttribute('data-value', '0')
    expect(within(forecast).getByTestId('forecast-bar-2026-12')).toHaveAttribute('data-value', '1')
    expect(within(forecast).getByTestId('forecast-bar-2027-01')).toHaveAttribute('data-value', '0')

    // The chart is an image with a real description, and the legend prints the
    // counts as text — colour is never the only carrier.
    expect(
      within(forecast).getByRole('img', { name: 'Doses due, next six months' }),
    ).toBeInTheDocument()
    expect(forecast).toHaveTextContent('1 overdue dose')
    expect(forecast).toHaveTextContent('1 due soon')
    expect(forecast).toHaveTextContent('December is the heavy month — 1 dose.')
    expect(within(forecast).getByRole('link', { name: 'Vaccinations' })).toHaveAttribute(
      'href',
      '/vaccinations',
    )
  })

  it('paints every forecast bar solid — no per-bar opacity — and names the accent in the legend', async () => {
    const ids = await seedHousehold()
    // A later-month dose gives the accent tone a bar to paint (the seeded pair
    // only covers overdue + the next month).
    await appendVaccination(
      {
        petId: ids.bellaId,
        vaccineTypeId: null,
        vaccineName: 'FVRCP',
        vaccinationDate: addDays(TODAY, -300),
        nextDueDate: addDays(TODAY, 40),
        vetName: null,
      },
      NOW,
    )
    renderDashboard()

    const forecast = await screen.findByTestId('due-forecast')
    const pathOf = (key: string): SVGPathElement | null =>
      within(forecast).getByTestId(`forecast-bar-${key}`).querySelector('path')

    // Status bars keep their status colour; the forward month is the accent at
    // full strength (no fill-opacity), so dark cannot read as disabled.
    expect(pathOf('overdue')).toHaveAttribute('fill', 'var(--status-overdue)')
    expect(pathOf('2026-12')).toHaveAttribute('fill', 'var(--status-due-soon)')
    expect(pathOf('2027-01')).toHaveAttribute('fill', 'var(--brand-accent)')

    for (const bar of within(forecast).getAllByTestId(/^forecast-bar-/)) {
      const path = bar.querySelector('path')
      expect(path).not.toBeNull()
      expect(path).not.toHaveAttribute('fill-opacity')
    }

    // The legend names every colour it uses, including the accent months.
    expect(forecast).toHaveTextContent('1 overdue dose')
    expect(forecast).toHaveTextContent('1 due soon')
    expect(forecast).toHaveTextContent('months ahead')
    expect(forecast).toHaveTextContent('December is the heavy month — 1 dose.')
  })

  it('draws the ten-week logging rhythm from the wider journal read', async () => {
    const ids = await seedHousehold()
    // Rows older than the newest six: only the wider journal read can see them,
    // and without them the rhythm would flatten to the limit.
    for (const day of [18, 19, 20]) {
      await createJournalEntry(
        {
          petId: ids.bellaId,
          kind: 'walk',
          occurredAt: localInstant(2026, 11, day),
          note: `Last week ${day}`,
          durationMinutes: null,
        },
        NOW,
      )
    }
    for (const day of [21, 22]) {
      await createJournalEntry(
        {
          petId: ids.bellaId,
          kind: 'walk',
          occurredAt: localInstant(2026, 9, day),
          note: `Oldest week ${day}`,
          durationMinutes: null,
        },
        NOW,
      )
    }
    renderDashboard()

    const rhythm = await screen.findByTestId('logging-rhythm')
    expect(within(rhythm).getByTestId('logging-total')).toHaveTextContent('7')
    expect(rhythm).toHaveTextContent('entries · 90 days')
    expect(rhythm).toHaveTextContent('2 this week')
    expect(rhythm).toHaveTextContent('3 last week')
    expect(rhythm).toHaveTextContent('0.5 / week')
    expect(
      within(rhythm).getByRole('img', { name: 'Journal entries per week' }),
    ).toBeInTheDocument()
  })

  it('lists the actual doses in the needs-attention rail, with per-row drill-downs', async () => {
    const ids = await seedHousehold()
    renderDashboard()

    const rail = await screen.findByTestId('attention-rail')
    const bellaRow = within(rail).getByTestId(`attention-row-${ids.attentionBella}`)
    const misoRow = within(rail).getByTestId(`attention-row-${ids.attentionMiso}`)

    expect(bellaRow).toHaveTextContent('Bella · Rabies')
    expect(bellaRow).toHaveTextContent('35 days overdue')
    expect(bellaRow).toHaveAttribute('href', `/pets/${ids.bellaId}/vaccinations?status=overdue`)
    expect(misoRow).toHaveTextContent('Miso · FeLV')
    expect(misoRow).toHaveTextContent('due in 10 days')
    expect(misoRow).toHaveAttribute('href', `/pets/${ids.misoId}/vaccinations?status=due_soon`)
  })

  it('shows every visit on the earliest upcoming day, and the newest journal entries', async () => {
    await seedHousehold()
    renderDashboard()

    const nextVisit = await screen.findByTestId('next-visit')
    expect(nextVisit).toHaveTextContent('Annual wellness check')
    expect(nextVisit).toHaveTextContent('Dental cleaning')
    expect(nextVisit).toHaveTextContent('Bella')

    const recent = await screen.findByTestId('recent-journal')
    expect(within(recent).getAllByTestId(/recent-journal-row-/)).toHaveLength(2)
    expect(recent).toHaveTextContent('Evening walk')
  })

  it('renders the empty household as zero counters and designed chart panels', async () => {
    await saveOwner({ name: 'Daniel Reyes', email: '', phone: '', address: '' })
    renderDashboard()

    const counters = await screen.findByTestId('dashboard-counters')
    expect(within(counters).getByTestId('counter-pets')).toHaveAttribute('data-count', '0')
    expect(within(counters).getByTestId('counter-overdue')).toHaveAttribute('data-count', '0')
    expect(within(counters).getByTestId('counter-due-soon')).toHaveAttribute('data-count', '0')
    expect(within(counters).getByTestId('counter-visits')).toHaveAttribute('data-count', '0')

    // The reachable empty Home: one next-step card, then panels with a next
    // action — never a fake axis.
    expect(await screen.findByTestId('dashboard-onboarding')).toHaveTextContent(
      'Start your household',
    )
    expect(screen.getByTestId('dashboard-onboarding-add')).toHaveAttribute('href', '/pets?new=1')

    const forecast = await screen.findByTestId('due-forecast')
    expect(within(forecast).getByTestId('due-forecast-empty')).toHaveTextContent(
      'No doses on record',
    )
    expect(within(forecast).queryByRole('img')).not.toBeInTheDocument()
    expect(within(forecast).getByTestId('due-forecast-empty-action')).toHaveAttribute(
      'href',
      '/vaccinations?new=1',
    )

    const rhythm = await screen.findByTestId('logging-rhythm')
    expect(within(rhythm).getByTestId('logging-rhythm-empty')).toHaveTextContent(
      'Nothing logged yet',
    )
    expect(within(rhythm).queryByRole('img')).not.toBeInTheDocument()
    expect(within(rhythm).getByTestId('logging-rhythm-empty-action')).toHaveAttribute(
      'href',
      '/journal',
    )

    expect(await screen.findByTestId('attention-empty')).toHaveTextContent(
      'Nothing needs attention',
    )
    expect(await screen.findByTestId('next-visit-empty')).toBeInTheDocument()
    // No journal rows: the logging panel already says it, so there is no second
    // empty list card.
    expect(screen.queryByTestId('recent-journal')).not.toBeInTheDocument()
  })
})
