/**
 * Home trend derivations (plan 08 P3 → plan 11).
 *
 * Plan 11 removed the due forecast, so this file now covers only the logging
 * rhythm — the one chart Home keeps. The derivation must stay pure (the clock
 * arrives as `now`), so every case below is a plain function call — no Dexie,
 * no fake timers, no React.
 *
 * The cases the plan names explicitly: the ten-week window, the 90-day total,
 * the DST week, and the empty journal.
 */
import { describe, expect, it } from 'vitest'

import { buildLoggingRhythm } from '@/lib/derivations/home-signals'
import type { JournalEntry } from '@/lib/rules/types'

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
