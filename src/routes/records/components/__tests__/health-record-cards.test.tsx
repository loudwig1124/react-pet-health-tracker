/**
 * Mobile Health records cards (plan 13 P2): one card per `RecordRow`, same
 * fields the `/records` table exposes, and the whole card is the edit entry
 * point (the table's row action) so the record sheet opens on tap.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { RecordsTableProps } from '@/components/app/RecordsTable'
import { formatDateKey } from '@/lib/format'
import type { RecordRow, RecordsTableQuery } from '@/lib/records-table'
import type { HealthRecord } from '@/lib/rules/types'
import { HealthRecordCards } from '@/routes/records/components/HealthRecordCards'

const ISO = '2026-01-01T00:00:00.000Z'

const RECORD: HealthRecord = {
  id: 'record-otitis',
  petId: 'pet-bella',
  recordedOn: '2026-11-18',
  condition: 'Bacterial otitis',
  diagnosis: 'Otitis externa',
  treatment: 'Ear flush and recheck in 10 days',
  prescribedMedication: 'Otomax',
  vetName: 'Dr. Lin',
  createdAt: ISO,
}

const ROW: RecordRow = {
  id: RECORD.id,
  record: RECORD,
  petId: RECORD.petId,
  petName: 'Bella',
  petSpecies: 'Dog',
  date: RECORD.recordedOn,
  title: 'Bacterial otitis',
  searchText: 'bacterial otitis otitis externa dr. lin bella',
}

const QUERY: RecordsTableQuery = { q: '', sort: 'date', dir: 'desc' }

function renderCards(overrides: Partial<RecordsTableProps> = {}) {
  const props: RecordsTableProps = {
    rows: [ROW],
    query: QUERY,
    onSortChange: vi.fn(),
    onEdit: vi.fn(),
    ...overrides,
  }
  render(<HealthRecordCards {...props} />)
  return props
}

describe('HealthRecordCards (mobile list)', () => {
  it('renders one card per record with the table fields', () => {
    renderCards()

    expect(screen.getByTestId('records-cards')).toBeInTheDocument()
    expect(screen.getAllByTestId(/^record-card-/u)).toHaveLength(1)

    const card = screen.getByTestId('record-card-record-otitis')
    expect(card).toHaveTextContent(formatDateKey(RECORD.recordedOn))
    expect(card).toHaveTextContent('Bella')
    expect(card).toHaveTextContent('Bacterial otitis')
    expect(card).toHaveTextContent('Otitis externa')
    expect(card).toHaveTextContent('Dr. Lin')
    expect(card).toHaveTextContent('Otomax')
    expect(card).toHaveTextContent('Ear flush and recheck in 10 days')
  })

  it('opens the record sheet through the same onEdit callback', () => {
    const props = renderCards()
    fireEvent.click(screen.getByTestId('record-card-record-otitis'))
    expect(props.onEdit).toHaveBeenCalledWith(RECORD)
  })

  it('is inert when the surface is read-only', () => {
    renderCards({ onEdit: undefined })
    const card = screen.getByTestId('record-card-record-otitis')
    expect(card.tagName).not.toBe('BUTTON')
    expect(screen.queryByText('Edit')).not.toBeInTheDocument()
  })

  it('keeps sort and direction reachable without a table header', () => {
    const props = renderCards()

    fireEvent.change(screen.getByTestId('records-cards-sort'), {
      target: { value: 'title' },
    })
    expect(props.onSortChange).toHaveBeenLastCalledWith('title', 'asc')

    fireEvent.click(screen.getByTestId('records-cards-sort-dir'))
    expect(props.onSortChange).toHaveBeenLastCalledWith('date', 'asc')
  })
})
