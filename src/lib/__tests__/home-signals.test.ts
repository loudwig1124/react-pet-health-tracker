/**
 * Home trend derivations (plan 08 P3, design REVIEW §6 "KPI Trends").
 *
 * The dashboard already loads every dose and, after the wider journal read,
 * every journal row; this module is the one place that turns those rows into
 * the six-month due forecast and the ten-week logging rhythm. It must stay
 * pure (the clock arrives as `now`), so every case below is a plain function
 * call — no Dexie, no fake timers, no React.
 *
 * The cases the plan names explicitly: the year boundary, a DST week, "overdue
 * is not a month", and the empty household.
 */
import { describe, expect, it } from 'vitest'

import { buildDueForecast, buildLoggingRhythm } from '@/lib/derivations/home-signals'
import type { JournalEntry, Vaccination } from '@/lib/rules/types'

let doseSequence = 0

function dose(input: {
  petId: string
  vaccineName: string
  nextDueDate: string | null
  vaccinationDate?: string
  vaccineTypeId?: string | null
  createdAt?: string
}): Vaccination {
  doseSequence += 1
  return {
    id: `dose-${String(doseSequence).padStart(3, '0')}`,
    petId: input.petId,
    vaccineTypeId: input.vaccineTypeId ?? null,
    vaccineName: input.vaccineName,
    vaccinationDate: input.vaccinationDate ?? '2025-01-01',
    nextDueDate: input.nextDueDate,
    vetName: null,
    createdAt: input.createdAt ?? '2025-01-01T00:00:00.000Z',
  }
}

let journalSequence = 0

interface JournalInput {
  petId?: string
  kind?: JournalEntry['kind']
  note?: string | null
}

/** A journal row at a fixed UTC instant (used by the DST case). */
function entryAtInstant(occurredAt: string, input: JournalInput = {}): JournalEntry {
  journalSequence += 1
  return {
    id: `journal-${String(journalSequence).padStart(3, '0')}`,
    petId: input.petId ?? 'bella',
    kind: input.kind ?? 'walk',
    occurredAt,
    note: input.note ?? null,
    durationMinutes: null,
    createdAt: occurredAt,
    updatedAt: occurredAt,
  }
}

type LocalTime = [year: number, month: number, day: number, hour?: number, minute?: number]

function localInstant([year, month, day, hour = 12, minute = 0]: LocalTime): string {
  return new Date(year, month - 1, day, hour, minute, 0, 0).toISOString()
}

/** A journal row at a **local** wall-clock time, which is what the bucketing reads. */
function entry(at: LocalTime, input: JournalInput = {}): JournalEntry {
  return entryAtInstant(localInstant(at), input)
}

/** Wednesday 2 December 2026, 10:00 local — the design's mock date. */
const MOCK_NOW = new Date(2026, 11, 2, 10, 0, 0)

describe('buildDueForecast — the next six months, overdue separate', () => {
  it('buckets current doses into overdue + six month bars', () => {
    const doses = [
      dose({ petId: 'bella', vaccineName: 'Rabies', nextDueDate: '2026-11-20' }),
      dose({ petId: 'bella', vaccineName: 'FVRCP', nextDueDate: '2026-11-27' }),
      dose({ petId: 'miso', vaccineName: 'FeLV', nextDueDate: '2026-12-12' }),
      dose({ petId: 'miso', vaccineName: 'RHDV2', nextDueDate: '2026-12-20' }),
      dose({ petId: 'coco', vaccineName: 'Rabies', nextDueDate: '2026-12-27' }),
      dose({ petId: 'coco', vaccineName: 'Leptospirosis', nextDueDate: '2027-01-10' }),
      dose({ petId: 'pepper', vaccineName: 'Myxomatosis', nextDueDate: '2027-02-01' }),
      dose({ petId: 'pepper', vaccineName: 'RHDV1', nextDueDate: '2027-03-10' }),
      dose({ petId: 'nala', vaccineName: 'Rabies', nextDueDate: '2027-04-05' }),
      dose({ petId: 'nala', vaccineName: 'FVRCP', nextDueDate: '2027-05-20' }),
      // One month beyond the six-month horizon.
      dose({ petId: 'nala', vaccineName: 'FeLV', nextDueDate: '2027-06-10' }),
    ]

    const forecast = buildDueForecast({ doses, now: MOCK_NOW, windowDays: 30 })

    expect(forecast.bars.map((bar) => [bar.key, bar.value])).toEqual([
      ['overdue', 2],
      ['2026-12', 3],
      ['2027-01', 1],
      ['2027-02', 1],
      ['2027-03', 1],
      ['2027-04', 1],
      ['2027-05', 1],
    ])
    expect(forecast.bars.map((bar) => bar.label)).toEqual([
      'Overdue',
      'Dec',
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
    ])
    expect(forecast.overdueDoses).toBe(2)
    // The 30-day window from 2 December reaches 1 January, so only the three
    // December doses are due soon.
    expect(forecast.dueSoonDoses).toBe(3)
    expect(forecast.laterDoses).toBe(1)
    expect(forecast.heavyMonth?.label).toBe('Dec')
    expect(forecast.heavyMonth?.value).toBe(3)
  })

  it('crosses the year boundary without reusing a month', () => {
    // Sunday 15 November 2026: the horizon is Nov → Apr, so it spans 2026/2027.
    const now = new Date(2026, 10, 15, 9, 0, 0)
    const doses = [
      dose({ petId: 'p1', vaccineName: 'Nov last day', nextDueDate: '2026-11-30' }),
      dose({ petId: 'p1', vaccineName: 'Dec first day', nextDueDate: '2026-12-01' }),
      dose({ petId: 'p1', vaccineName: 'Jan first day', nextDueDate: '2027-01-01' }),
      dose({ petId: 'p1', vaccineName: 'Feb last day', nextDueDate: '2027-02-28' }),
      dose({ petId: 'p1', vaccineName: 'Mar mid', nextDueDate: '2027-03-15' }),
      dose({ petId: 'p1', vaccineName: 'Apr last day', nextDueDate: '2027-04-30' }),
      dose({ petId: 'p1', vaccineName: 'May first day', nextDueDate: '2027-05-01' }),
    ]

    const forecast = buildDueForecast({ doses, now, windowDays: 30 })

    expect(forecast.bars.map((bar) => bar.key)).toEqual([
      'overdue',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
    ])
    expect(forecast.bars.map((bar) => bar.value)).toEqual([0, 1, 1, 1, 1, 1, 1])
    expect(forecast.bars[3]?.fullLabel).toBe('January 2027')
    expect(forecast.laterDoses).toBe(1)
  })

  it('never folds an overdue dose into the current month', () => {
    const doses = [
      dose({ petId: 'p1', vaccineName: 'Last week', nextDueDate: '2026-11-28' }),
      dose({ petId: 'p1', vaccineName: 'Yesterday', nextDueDate: '2026-12-01' }),
      dose({ petId: 'p1', vaccineName: 'Today', nextDueDate: '2026-12-02' }),
    ]

    const forecast = buildDueForecast({ doses, now: MOCK_NOW, windowDays: 30 })

    // Both past dates are the overdue bar; only today's dose is December's.
    expect(forecast.bars[0]).toMatchObject({ key: 'overdue', value: 2 })
    expect(forecast.bars[1]).toMatchObject({ key: '2026-12', value: 1 })
    expect(forecast.dueSoonDoses).toBe(1)
  })

  it('keeps the horizon boundary on the sixth month’s last day', () => {
    // 2 Dec 2026 → Dec, Jan, Feb, Mar, Apr, May; 31 May is in, 1 June is out.
    const doses = [
      dose({ petId: 'p1', vaccineName: 'May last day', nextDueDate: '2027-05-31' }),
      dose({ petId: 'p1', vaccineName: 'Jun first day', nextDueDate: '2027-06-01' }),
    ]

    const forecast = buildDueForecast({ doses, now: MOCK_NOW, windowDays: 30 })

    expect(forecast.bars[6]).toMatchObject({ key: '2027-05', value: 1 })
    expect(forecast.laterDoses).toBe(1)
  })

  it('counts the newest dose per vaccine for each pet, never the history row', () => {
    const doses = [
      // Superseded history: the old overdue dose must not re-enter the forecast.
      dose({
        petId: 'bella',
        vaccineName: 'Rabies',
        vaccinationDate: '2024-01-01',
        nextDueDate: '2025-01-01',
      }),
      dose({
        petId: 'bella',
        vaccineName: 'Rabies',
        vaccinationDate: '2026-06-01',
        nextDueDate: '2027-01-01',
      }),
      // The same vaccine name on another pet is a different current dose.
      dose({
        petId: 'miso',
        vaccineName: 'Rabies',
        vaccinationDate: '2026-01-01',
        nextDueDate: '2026-12-20',
      }),
      // A dose with no due date is not scheduled at all.
      dose({ petId: 'miso', vaccineName: 'Microchip', nextDueDate: null }),
    ]

    const forecast = buildDueForecast({ doses, now: MOCK_NOW, windowDays: 30 })

    expect(forecast.bars[0]?.value).toBe(0)
    expect(forecast.bars[1]?.value).toBe(1)
    expect(forecast.bars[2]?.value).toBe(1)
    expect(forecast.overdueDoses).toBe(0)
  })

  it('returns seven zero bars and no heavy month for an empty household', () => {
    const forecast = buildDueForecast({ doses: [], now: MOCK_NOW, windowDays: 30 })

    expect(forecast.bars).toHaveLength(7)
    expect(forecast.bars.every((bar) => bar.value === 0)).toBe(true)
    expect(forecast.overdueDoses).toBe(0)
    expect(forecast.dueSoonDoses).toBe(0)
    expect(forecast.laterDoses).toBe(0)
    expect(forecast.heavyMonth).toBeNull()
  })
})

describe('buildLoggingRhythm — ten Monday–Sunday weeks', () => {
  it('buckets the ten weeks oldest-first and reads this/last week', () => {
    const rhythm = buildLoggingRhythm({
      entries: [
        entry([2026, 9, 28, 9]), // first week, Monday
        entry([2026, 10, 4, 23]), // first week, Sunday
        entry([2026, 10, 5, 0]), // second week, Monday
        entry([2026, 11, 30, 8]), // current week, Monday
        entry([2026, 12, 2, 18]), // current week, Wednesday
      ],
      now: new Date(2026, 11, 2, 18, 30, 0),
    })

    expect(rhythm.weeks).toHaveLength(10)
    expect(rhythm.weeks[0]?.weekStart).toBe('2026-09-28')
    expect(rhythm.weeks[9]?.weekStart).toBe('2026-11-30')
    expect(rhythm.weeks.map((week) => week.count)).toEqual([2, 1, 0, 0, 0, 0, 0, 0, 0, 2])
    expect(rhythm.thisWeek).toBe(2)
    expect(rhythm.lastWeek).toBe(0)
    expect(rhythm.total90Days).toBe(5)
    // 5 entries across the 13 weeks a 90-day window spans.
    expect(rhythm.averagePerWeek).toBe(0.4)
  })

  it('keeps the 90-day total separate from the ten-week series', () => {
    const rhythm = buildLoggingRhythm({
      entries: [
        // 89 days before 2 Dec: inside the 90 calendar days ending today.
        entry([2026, 9, 4]),
        // 90 days before 2 Dec: the day before the 90-day window starts.
        entry([2026, 9, 3]),
        entry([2026, 7, 1]),
      ],
      now: new Date(2026, 11, 2, 18, 30, 0),
    })

    expect(rhythm.total90Days).toBe(1)
    expect(rhythm.weeks.every((week) => week.count === 0)).toBe(true)
    expect(rhythm.averagePerWeek).toBe(0.1)
  })

  it('keeps a DST week intact and buckets by local day', () => {
    // The machine timezone has no transition; pin the zone for this call only.
    const previous = process.env.TZ
    process.env.TZ = 'America/New_York'
    try {
      const rhythm = buildLoggingRhythm({
        entries: [
          // Sat 7 Mar 23:30 EST — before the spring-forward transition.
          entryAtInstant('2026-03-08T04:30:00.000Z'),
          // Sun 8 Mar 23:30 EDT — after it; this UTC instant is already Monday.
          entryAtInstant('2026-03-09T03:30:00.000Z'),
          // Mon 9 Mar 01:30 EDT — the next local week.
          entryAtInstant('2026-03-09T05:30:00.000Z'),
        ],
        now: new Date('2026-03-11T16:00:00.000Z'),
      })

      // The transition week (Mon 2 – Sun 8 Mar) keeps all of its local days.
      expect(rhythm.weeks[8]?.weekStart).toBe('2026-03-02')
      expect(rhythm.weeks[8]?.count).toBe(2)
      expect(rhythm.weeks[9]?.weekStart).toBe('2026-03-09')
      expect(rhythm.weeks[9]?.count).toBe(1)
      expect(rhythm.lastWeek).toBe(2)
      expect(rhythm.thisWeek).toBe(1)
    } finally {
      if (previous === undefined) {
        delete process.env.TZ
      } else {
        process.env.TZ = previous
      }
    }
  })

  it('returns zeroes, never NaN, for an empty journal', () => {
    const rhythm = buildLoggingRhythm({ entries: [], now: new Date(2026, 11, 2, 18, 30, 0) })

    expect(rhythm.weeks).toHaveLength(10)
    expect(rhythm.weeks.every((week) => week.count === 0)).toBe(true)
    expect(rhythm.thisWeek).toBe(0)
    expect(rhythm.lastWeek).toBe(0)
    expect(rhythm.total90Days).toBe(0)
    expect(rhythm.averagePerWeek).toBe(0)
  })
})
