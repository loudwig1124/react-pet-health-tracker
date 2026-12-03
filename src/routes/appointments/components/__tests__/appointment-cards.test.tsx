/**
 * Mobile Appointments cards (plan 13 P2): same `AppointmentView` props as the
 * desktop table, one card per visit, and only a scheduled visit is a control
 * (terminal visits are immutable — R3).
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { Appointment, Pet } from '@/lib/rules/types'
import type { AppointmentView } from '@/lib/schedule/appointments'
import { formatDateTime, formatDateTimeWithYear } from '@/lib/schedule/format'

import { AppointmentCards } from '../AppointmentCards'
import type { AppointmentTableProps } from '../AppointmentTable'

const ISO = '2026-01-01T00:00:00.000Z'

const BELLA: Pet = {
  id: 'pet-bella',
  ownerId: 'owner',
  name: 'Bella',
  species: 'Dog',
  breed: null,
  sex: 'female',
  dateOfBirth: '2022-04-12',
  weightKg: 12.4,
  microchip: null,
  createdAt: ISO,
  updatedAt: ISO,
}

const UPCOMING: Appointment = {
  id: 'visit-upcoming',
  petId: BELLA.id,
  clinicName: 'Paws & Claws Veterinary Clinic',
  purpose: 'Annual wellness check',
  scheduledAt: '2026-12-11T09:30:00.000Z',
  status: 'scheduled',
  completedAt: null,
  cancelReason: null,
  createdAt: ISO,
  updatedAt: ISO,
}

const COMPLETED: Appointment = {
  ...UPCOMING,
  id: 'visit-completed',
  purpose: 'Dental cleaning',
  scheduledAt: '2026-11-02T09:30:00.000Z',
  status: 'completed',
  completedAt: '2026-11-02T10:05:00.000Z',
}

const UPCOMING_VIEW: AppointmentView = {
  appointment: UPCOMING,
  pet: BELLA,
  petLabel: 'Bella',
  day: '2026-12-11',
  isUpcoming: true,
}

const COMPLETED_VIEW: AppointmentView = {
  appointment: COMPLETED,
  pet: BELLA,
  petLabel: 'Bella',
  day: '2026-11-02',
  isUpcoming: false,
}

function renderCards(overrides: Partial<AppointmentTableProps> = {}) {
  const props: AppointmentTableProps = {
    views: [UPCOMING_VIEW, COMPLETED_VIEW],
    sort: 'when',
    direction: 'asc',
    onSort: vi.fn(),
    onManage: vi.fn(),
    ...overrides,
  }
  render(<AppointmentCards {...props} />)
  return props
}

describe('AppointmentCards (mobile list)', () => {
  it('renders one card per visit with when / pet / clinic / purpose / status', () => {
    renderCards()

    expect(screen.getByTestId('appointments-cards')).toBeInTheDocument()
    expect(screen.getAllByTestId(/^appointment-card-/u)).toHaveLength(2)

    const card = screen.getByTestId('appointment-card-visit-upcoming')
    expect(card).toHaveTextContent(formatDateTime(UPCOMING.scheduledAt))
    expect(card).toHaveTextContent('Bella')
    expect(card).toHaveTextContent('Paws & Claws Veterinary Clinic')
    expect(card).toHaveTextContent('Annual wellness check')
    expect(card).toHaveTextContent('Scheduled')
    expect(card).toHaveAttribute('data-status', 'scheduled')
  })

  it('opens a scheduled visit and leaves a closed visit inert', () => {
    const props = renderCards()

    fireEvent.click(screen.getByTestId('appointment-card-visit-upcoming'))
    expect(props.onManage).toHaveBeenCalledWith(UPCOMING_VIEW)

    const closed = screen.getByTestId('appointment-card-visit-completed')
    expect(closed.tagName).not.toBe('BUTTON')
    expect(closed).toHaveTextContent('Completed')
    expect(closed).toHaveTextContent(formatDateTimeWithYear(COMPLETED.completedAt!))
    fireEvent.click(closed)
    expect(props.onManage).toHaveBeenCalledTimes(1)
  })

  it('renders the table empty content when there are no visits', () => {
    renderCards({ views: [], emptyContent: <p>Nothing for this filter</p> })
    expect(screen.getByTestId('appointments-cards')).toHaveTextContent('Nothing for this filter')
  })

  it('keeps sort reachable without a table header', () => {
    const props = renderCards()
    fireEvent.change(screen.getByTestId('appointments-cards-sort'), {
      target: { value: 'clinic' },
    })
    expect(props.onSort).toHaveBeenLastCalledWith('clinic')
    fireEvent.click(screen.getByTestId('appointments-cards-sort-dir'))
    expect(props.onSort).toHaveBeenLastCalledWith('when')
  })
})
