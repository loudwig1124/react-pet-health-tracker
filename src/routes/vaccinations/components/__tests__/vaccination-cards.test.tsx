/**
 * Mobile Vaccinations cards (plan 13 P2): the phone list must be driven by the
 * same `VaccinationView` array the desktop table renders, so these tests hand
 * the card component the exact props `VaccinationsTable` takes and assert the
 * fields the table's row exposes.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { Pet, Vaccination } from '@/lib/rules/types'
import { formatDateKey } from '@/lib/schedule/format'
import type { VaccinationView } from '@/lib/schedule/vaccinations'

import { VaccinationCards } from '../VaccinationCards'
import type { VaccinationsTableProps } from '../VaccinationsTable'

const ISO = '2026-01-01T00:00:00.000Z'

const BELLA: Pet = {
  id: 'pet-bella',
  ownerId: 'owner',
  name: 'Bella',
  species: 'Dog',
  breed: 'Golden Retriever mix',
  sex: 'female',
  dateOfBirth: '2022-04-12',
  weightKg: 12.4,
  microchip: null,
  createdAt: ISO,
  updatedAt: ISO,
}

const RABIES: Vaccination = {
  id: 'dose-rabies',
  petId: BELLA.id,
  vaccineTypeId: null,
  vaccineName: 'Rabies',
  vaccinationDate: '2025-01-10',
  nextDueDate: '2026-01-18',
  vetName: 'Dr. Lin',
  createdAt: ISO,
}

const DHPP: Vaccination = {
  ...RABIES,
  id: 'dose-dhpp',
  vaccineName: 'DHPP',
  vaccinationDate: '2025-02-02',
  nextDueDate: null,
}

const OVERDUE: VaccinationView = {
  dose: RABIES,
  pet: BELLA,
  petLabel: 'Bella',
  vaccineLabel: 'Rabies',
  vaccineKey: 'name:rabies',
  isCurrent: true,
  dueStatus: 'overdue',
  chipStatus: 'overdue',
  petStatus: 'overdue',
}

const SUPERSEDED: VaccinationView = {
  dose: DHPP,
  pet: BELLA,
  petLabel: 'Bella',
  vaccineLabel: 'DHPP',
  vaccineKey: 'name:dhpp',
  isCurrent: false,
  dueStatus: 'up_to_date',
  chipStatus: 'superseded',
  petStatus: 'overdue',
}

function renderCards(overrides: Partial<VaccinationsTableProps> = {}) {
  const props: VaccinationsTableProps = {
    views: [OVERDUE, SUPERSEDED],
    search: { sort: 'given', dir: 'desc' },
    onSort: vi.fn(),
    onManage: vi.fn(),
    ...overrides,
  }
  render(<VaccinationCards {...props} />)
  return props
}

describe('VaccinationCards (mobile list)', () => {
  it('renders one card per view with the table row fields', () => {
    renderCards()

    expect(screen.getByTestId('vaccinations-cards')).toBeInTheDocument()
    expect(screen.getAllByTestId(/^vaccination-card-/u)).toHaveLength(2)

    const card = screen.getByTestId('vaccination-card-dose-rabies')
    expect(card).toHaveTextContent('Bella')
    expect(card).toHaveTextContent('Rabies')
    expect(card).toHaveTextContent(
      new RegExp(`Given\\s*${formatDateKey(RABIES.vaccinationDate)}`, 'u'),
    )
    expect(card).toHaveTextContent(
      new RegExp(`Next due\\s*${formatDateKey(RABIES.nextDueDate!)}`, 'u'),
    )
    // The same shared chip the desktop row renders, not a second status map.
    expect(card).toHaveTextContent('Overdue')
    expect(card).toHaveAttribute('data-dose-status', 'overdue')
    expect(card).toHaveAttribute('data-superseded', 'false')

    const history = screen.getByTestId('vaccination-card-dose-dhpp')
    expect(history).toHaveTextContent('Superseded')
    expect(history).toHaveAttribute('data-superseded', 'true')
    expect(history).toHaveAttribute('data-dose-status', 'up_to_date')
    // A dose with no booster still states the field rather than dropping it.
    expect(history).toHaveTextContent(/Next due\s*—/u)
  })

  it('opens the row actions through the same onManage callback', () => {
    const props = renderCards()
    fireEvent.click(screen.getByTestId('vaccination-card-dose-rabies'))
    expect(props.onManage).toHaveBeenCalledTimes(1)
    expect(props.onManage).toHaveBeenCalledWith(OVERDUE)
  })

  it('keeps sort reachable without a table header', () => {
    const props = renderCards({ search: { sort: 'given', dir: 'desc' } })

    fireEvent.change(screen.getByTestId('vaccinations-cards-sort'), {
      target: { value: 'status' },
    })
    expect(props.onSort).toHaveBeenLastCalledWith('status')

    // The direction control re-runs the current key, which flips its direction
    // in the page's own sort reducer (same behaviour as clicking the header).
    fireEvent.click(screen.getByTestId('vaccinations-cards-sort-dir'))
    expect(props.onSort).toHaveBeenLastCalledWith('given')
  })
})
