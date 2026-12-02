import { describe, expect, it } from 'vitest'

import {
  DEFAULT_APPOINTMENT_SEARCH,
  DEFAULT_VACCINATION_SEARCH,
  defaultAppointmentDirection,
  defaultVaccinationDirection,
  nextSortChange,
  parseAppointmentSearch,
  parseVaccinationSearch,
  serializeAppointmentSearch,
  serializeVaccinationSearch,
} from './query'

const params = (search: string): URLSearchParams => new URLSearchParams(search)

describe('appointments URL state (F6)', () => {
  it('defaults to the upcoming table with no pet request and no day', () => {
    expect(parseAppointmentSearch(params(''))).toEqual(DEFAULT_APPOINTMENT_SEARCH)
    expect(serializeAppointmentSearch(DEFAULT_APPOINTMENT_SEARCH).toString()).toBe('')
  })

  it('ignores a legacy ?pet= parameter: the path is the only pet scope (T6-01)', () => {
    expect(parseAppointmentSearch(params('?pet=demo-pet-bella'))).toEqual(
      DEFAULT_APPOINTMENT_SEARCH,
    )
    expect(parseAppointmentSearch(params('?pet=all'))).toEqual(DEFAULT_APPOINTMENT_SEARCH)
    expect(
      serializeAppointmentSearch({ ...DEFAULT_APPOINTMENT_SEARCH, day: '2026-11-26' }).get('pet'),
    ).toBeNull()
  })

  it('round-trips status, view, day, sort and direction through the URL', () => {
    const first = parseAppointmentSearch(
      params('status=past&view=calendar&day=2026-11-26&sort=pet&dir=desc'),
    )
    expect(first).toMatchObject({
      status: 'past',
      view: 'calendar',
      day: '2026-11-26',
      sort: 'pet',
      dir: 'desc',
    })
    const second = parseAppointmentSearch(serializeAppointmentSearch(first))
    expect(second).toEqual(first)
    expect(serializeAppointmentSearch(second).toString()).toBe(
      'status=past&view=calendar&day=2026-11-26&sort=pet&dir=desc',
    )
  })

  it('ignores invalid values instead of throwing, keeping the screen usable', () => {
    const parsed = parseAppointmentSearch(
      params('status=tomorrow&view=grid&day=2026-02-30&sort=mood&dir=sideways'),
    )
    expect(parsed).toEqual(DEFAULT_APPOINTMENT_SEARCH)
  })

  it('defaults the when direction per segment: upcoming soonest-first, past newest-first', () => {
    expect(defaultAppointmentDirection('upcoming', 'when')).toBe('asc')
    expect(defaultAppointmentDirection('past', 'when')).toBe('desc')
    expect(parseAppointmentSearch(params('status=past')).dir).toBe('desc')
    expect(parseAppointmentSearch(params('status=upcoming')).dir).toBe('asc')
  })

  it('flips direction when the active column is clicked and keeps a segment default otherwise', () => {
    expect(nextSortChange('when', 'asc', 'when', 'asc')).toEqual({ sort: 'when', dir: 'desc' })
    expect(nextSortChange('when', 'desc', 'pet', 'asc')).toEqual({ sort: 'pet', dir: 'asc' })
  })
})

describe('vaccinations URL state (F6)', () => {
  it('defaults to every status/vaccine, newest dose first', () => {
    expect(parseVaccinationSearch(params(''))).toEqual(DEFAULT_VACCINATION_SEARCH)
    expect(serializeVaccinationSearch(DEFAULT_VACCINATION_SEARCH).toString()).toBe('')
  })

  it('reads the overdue drill-down URL used by the dashboard/sidebar', () => {
    const parsed = parseVaccinationSearch(params('?status=overdue'))
    expect(parsed.status).toBe('overdue')
  })

  it('round-trips status, vaccine and sort (the reload/bookmark contract)', () => {
    const first = parseVaccinationSearch(params('status=due_soon&vaccine=type%3Avaccine-rabies'))
    expect(first).toMatchObject({
      status: 'due_soon',
      vaccineKey: 'type:vaccine-rabies',
      sort: 'given',
      dir: 'desc',
    })
    const second = parseVaccinationSearch(serializeVaccinationSearch(first))
    expect(second).toEqual(first)
    expect(serializeVaccinationSearch(first).get('pet')).toBeNull()
  })

  it('drops unknown status/sort and empty vaccine values', () => {
    const parsed = parseVaccinationSearch(params('status=late&sort=name&pet=&vaccine='))
    expect(parsed).toEqual(DEFAULT_VACCINATION_SEARCH)
  })

  it('gives each sort column a sensible natural direction', () => {
    expect(defaultVaccinationDirection('given')).toBe('desc')
    expect(defaultVaccinationDirection('next')).toBe('desc')
    expect(defaultVaccinationDirection('status')).toBe('asc')
    expect(defaultVaccinationDirection('pet')).toBe('asc')
  })
})
