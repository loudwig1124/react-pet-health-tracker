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

    // The lazy island + cold IndexedDB can exceed the 1 s default on a loaded
    // machine; the assertion is about content, not latency.
    const counters = await screen.findByTestId('dashboard-counters', undefined, {
      timeout: 5_000,
    })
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

  it('renders the plan-12 rows: next appointments + calendar, then attention + journal', async () => {
    await seedHousehold()
    renderDashboard()

    const row1 = await screen.findByTestId('dashboard-appointments-row')
    const next = within(row1).getByTestId('next-appointments')
    expect(within(next).getByTestId('dashboard-next-appointments-count')).toHaveTextContent('2')
    const visits = within(next).getAllByTestId(/^next-appointment-/)
    expect(visits).toHaveLength(2)
    // Soonest first: Bella at 10:00 leads Miso at 11:00.
    expect(visits[0]).toHaveTextContent('Bella')
    expect(visits[1]).toHaveTextContent('Miso')
    expect(within(visits[0]!).getByText('Scheduled')).toBeInTheDocument()
    expect(within(next).getByRole('link', { name: 'All appointments' })).toHaveAttribute(
      'href',
      '/appointments',
    )
    const calendarCard = within(row1).getByTestId('home-calendar')
    const calendar = await within(calendarCard).findByTestId('appointments-calendar', undefined, {
      timeout: 5_000,
    })
    expect(calendar).toHaveAttribute('data-month', `${TODAY.slice(0, 7)}-01`)
    // Both seeded visits land today, so the visible month marks exactly one day.
    expect(within(calendarCard).getByTestId('dashboard-calendar-count')).toHaveTextContent('1')
    expect(calendar.querySelectorAll('[class*="after:bg-primary"]')).toHaveLength(1)
    // The habit is one caption line, not a chart.
    expect(within(calendarCard).getByTestId('home-calendar-caption')).toHaveTextContent(
      '2 entries · 2 this week',
    )
    expect(within(row1).queryAllByRole('img')).toHaveLength(0)
    expect(screen.queryByTestId('logging-rhythm')).not.toBeInTheDocument()

    const row2 = await screen.findByTestId('dashboard-cards')
    expect(within(row2).getByTestId('attention-rail')).toBeInTheDocument()
    const recent = within(row2).getByTestId('recent-journal')
    expect(within(recent).getAllByTestId(/recent-journal-row-/)).toHaveLength(2)
    expect(recent).toHaveTextContent('Evening walk')

    // Plan 11 removed the forecast and the Next visit card entirely.
    expect(screen.queryByTestId('due-forecast')).not.toBeInTheDocument()
    expect(screen.queryByTestId('next-visit')).not.toBeInTheDocument()
  })

  it('caps Next appointments at four rows while the header counts all of them', async () => {
    const ids = await seedHousehold()
    // Four more future visits: six upcoming in total, two past the cap.
    for (let index = 0; index < 4; index += 1) {
      await createAppointment(
        {
          petId: index % 2 === 0 ? ids.bellaId : ids.misoId,
          clinicName: 'Paws & Claws',
          purpose: `Later visit ${index + 1}`,
          scheduledAt: new Date(NOW.getTime() + (index + 3) * 3_600_000).toISOString(),
        },
        NOW,
      )
    }
    renderDashboard()

    const card = await screen.findByTestId('next-appointments')
    expect(within(card).getByTestId('dashboard-next-appointments-count')).toHaveTextContent('6')
    const rows = within(card).getAllByTestId(/^next-appointment-/)
    expect(rows).toHaveLength(4)
    // Soonest first, still.
    expect(rows[0]).toHaveTextContent('Bella')
    expect(rows[1]).toHaveTextContent('Miso')
    // Columns are When · Pet · Status; the trimmed set never prints clinic/purpose.
    expect(rows[0]).toHaveTextContent(/\d{1,2}:\d{2}/u)
    expect(within(rows[0]!).getByText('Scheduled')).toBeInTheDocument()
    expect(card).not.toHaveTextContent('Paws & Claws')
    expect(card).not.toHaveTextContent('Annual wellness check')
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

    const next = await screen.findByTestId('next-appointments')
    expect(within(next).getByTestId('next-appointments-empty')).toHaveTextContent(
      'No upcoming visits',
    )
    expect(within(next).getByTestId('next-appointments-book')).toHaveAttribute(
      'href',
      '/appointments?new=1',
    )

    const calendarCard = await screen.findByTestId('home-calendar')
    expect(within(calendarCard).getByTestId('home-calendar-caption')).toHaveTextContent(
      '0 entries · 0 this week',
    )
    expect(within(calendarCard).queryByTestId('dashboard-calendar-count')).not.toBeInTheDocument()
    expect(within(calendarCard).queryByRole('img')).not.toBeInTheDocument()

    expect(await screen.findByTestId('attention-empty')).toHaveTextContent(
      'Nothing needs attention',
    )
    expect(screen.queryByTestId('next-visit')).not.toBeInTheDocument()
    expect(screen.queryByTestId('due-forecast')).not.toBeInTheDocument()
    // No journal rows: the logging panel already says it, so there is no second
    // empty list card.
    expect(screen.queryByTestId('recent-journal')).not.toBeInTheDocument()
  })
})
