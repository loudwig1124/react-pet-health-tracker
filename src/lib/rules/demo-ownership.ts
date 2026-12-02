/**
 * R7 — demo rows are owned by exact ids, never an id range.
 *
 * The Flutter bug (D1) deleted `id >= 9000`, which destroyed household rows
 * created after seeding. The React id spaces cannot collide — user rows use
 * UUIDs, demo rows literal `demo-*` ids — but ownership is still decided by
 * these fixed lists, never by a prefix test or a range. The `demo-*` prefix is
 * only a readability aid.
 *
 * The household is the six-pet Daniel Ludwig demo (decision 6): 6 pets,
 * 40 vaccinations, 30 clinical notes, 24 appointments and 60 journal entries
 * (160 non-owner rows). The row plan below is frozen data, and every id is
 * derived from it with a literal per-row slug — still enumerable and exact, so
 * clear/reseed can never widen to a range (R7).
 *
 * Also carries the seed's deterministic `createdAt` contract (strictly
 * increasing, at most the seed instant) so same-millisecond ties cannot make
 * the newest-dose tie-break tests order-dependent (01 D6a / 06 §4).
 *
 * Pure: store-agnostic. The Dexie seed/clear code imports these lists.
 */

import { instantMs } from './calendar'
import { DEFAULT_OWNER_NAME, DEMO_OWNER_PERSONA_NAME } from './constants'
import type { IsoInstant, Owner, OwnerDraft } from './types'

/** The six demo pets, in seed order. The slug is a readability aid only. */
export const DEMO_PET_SLUGS = ['bella', 'miso', 'coco', 'nala', 'pepper', 'juniper'] as const

export type DemoPetSlug = (typeof DEMO_PET_SLUGS)[number]

/**
 * The frozen row plan. The per-pet counts are the whole contract: every id list
 * below is derived from them, so the seeded rows and the ownership lists cannot
 * drift apart without failing a test.
 */
export const DEMO_VACCINATION_COUNTS: Readonly<Record<DemoPetSlug, number>> = {
  bella: 8,
  miso: 7,
  coco: 7,
  nala: 7,
  pepper: 6,
  juniper: 5,
}

export const DEMO_HEALTH_RECORD_COUNTS: Readonly<Record<DemoPetSlug, number>> = {
  bella: 5,
  miso: 5,
  coco: 5,
  nala: 5,
  pepper: 5,
  juniper: 5,
}

export const DEMO_JOURNAL_COUNTS: Readonly<Record<DemoPetSlug, number>> = {
  bella: 10,
  miso: 10,
  coco: 10,
  nala: 10,
  pepper: 10,
  juniper: 10,
}

export const DEMO_APPOINTMENT_COUNT = 24

/** `demo-vaccination-bella-01` … one literal id per planned row. */
function perPetIds(prefix: string, counts: Readonly<Record<DemoPetSlug, number>>): string[] {
  return DEMO_PET_SLUGS.flatMap((slug) =>
    Array.from(
      { length: counts[slug] },
      (_, index) => `${prefix}${slug}-${String(index + 1).padStart(2, '0')}`,
    ),
  )
}

export const demoPetIds = [
  'demo-pet-bella',
  'demo-pet-miso',
  'demo-pet-coco',
  'demo-pet-nala',
  'demo-pet-pepper',
  'demo-pet-juniper',
] as const

export const demoVaccinationIds = perPetIds('demo-vaccination-', DEMO_VACCINATION_COUNTS)

export const demoHealthRecordIds = perPetIds('demo-record-', DEMO_HEALTH_RECORD_COUNTS)

export const demoAppointmentIds: readonly string[] = Array.from(
  { length: DEMO_APPOINTMENT_COUNT },
  (_, index) => `demo-appointment-${String(index + 1).padStart(2, '0')}`,
)

export const demoJournalEntryIds = perPetIds('demo-journal-', DEMO_JOURNAL_COUNTS)

/** The seed's total non-owner row count (160 for the current household). */
export const TOTAL_DEMO_ROWS =
  demoPetIds.length +
  demoVaccinationIds.length +
  demoHealthRecordIds.length +
  demoAppointmentIds.length +
  demoJournalEntryIds.length

/** Per-store counts, so a test never restates a literal the seed can change. */
export const DEMO_ROW_COUNTS = {
  pets: demoPetIds.length,
  vaccinations: demoVaccinationIds.length,
  healthRecords: demoHealthRecordIds.length,
  appointments: demoAppointmentIds.length,
  journalEntries: demoJournalEntryIds.length,
} as const

export const demoOwnerPersonaName = DEMO_OWNER_PERSONA_NAME

/**
 * The contact details the seed writes for Daniel Ludwig. They are part of the
 * persona, not a placeholder: clearing the sample restores "My household" only
 * while the stored fields still equal these values (a user edit is kept — even
 * a user edit to one of the fields).
 */
export const demoOwnerContact = Object.freeze({
  email: 'daniel.ludwig@example.com',
  phone: '+63 917 555 0142',
  address: '18 Rosario Street, Barangay Poblacion, Makati City 1210',
})

export type DemoTable = 'pet' | 'vaccination' | 'healthRecord' | 'appointment' | 'journalEntry'

const DEMO_IDS_BY_TABLE: Record<DemoTable, readonly string[]> = {
  pet: demoPetIds,
  vaccination: demoVaccinationIds,
  healthRecord: demoHealthRecordIds,
  appointment: demoAppointmentIds,
  journalEntry: demoJournalEntryIds,
}

/** The authoritative id list for one table. */
export function demoIdsFor(table: DemoTable): readonly string[] {
  return DEMO_IDS_BY_TABLE[table]
}

export function allDemoIds(): readonly string[] {
  return (Object.keys(DEMO_IDS_BY_TABLE) as DemoTable[]).flatMap((table) => demoIdsFor(table))
}

/** Readability aid only — never use this to decide ownership (R7). */
export function isDemoPrefixId(id: string): boolean {
  return id.startsWith('demo-')
}

/** Authoritative membership test: is this id one of the fixed demo ids? */
export function isDemoEntityId(table: DemoTable, id: string): boolean {
  return demoIdsFor(table).includes(id)
}

export interface DemoPartition<Row> {
  demo: Row[]
  user: Row[]
}

/**
 * Splits rows by exact demo-id membership. A row whose id merely starts with
 * `demo-` but is not on the list is a user row — no range, no prefix.
 */
export function partitionDemoRows<Row extends { id: string }>(
  rows: readonly Row[],
  table: DemoTable,
): DemoPartition<Row> {
  const ids = new Set(demoIdsFor(table))
  const demo: Row[] = []
  const user: Row[] = []
  for (const row of rows) {
    ;(ids.has(row.id) ? demo : user).push(row)
  }
  return { demo, user }
}

/** Exact demo ids that are not present — used by reseed/clear assertions. */
export function missingDemoIds<Row extends { id: string }>(
  rows: readonly Row[],
  table: DemoTable,
): string[] {
  const present = new Set(rows.map((row) => row.id))
  return demoIdsFor(table).filter((id) => !present.has(id))
}

/** "Demo exists" must check the same lists as clear/reseed (R7). */
export function hasAnyDemoRows<Row extends { id: string }>(
  rows: readonly Row[],
  table: DemoTable,
): boolean {
  const ids = new Set(demoIdsFor(table))
  return rows.some((row) => ids.has(row.id))
}

/** One second between seeded rows: unique and strictly increasing. */
export const DEMO_CREATED_AT_STEP_MS = 1000

/**
 * The seed `createdAt` contract: fixed row order, unique ISO instants ending at
 * `seedNow`. Example: index 0 with 5 rows → `seedNow − 4 s`.
 */
export function createDemoCreatedAt(
  seedNow: Date | string,
  rowIndex: number,
  totalRows: number,
): IsoInstant {
  if (!Number.isInteger(totalRows) || totalRows <= 0) {
    throw new RangeError(`totalRows must be a positive integer, received ${totalRows}`)
  }
  if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= totalRows) {
    throw new RangeError(`rowIndex must be within 0..${totalRows - 1}, received ${rowIndex}`)
  }
  const nowMs = instantMs(seedNow)
  return new Date(nowMs - (totalRows - 1 - rowIndex) * DEMO_CREATED_AT_STEP_MS).toISOString()
}

/** Throws unless every `createdAt` is strictly later than the previous row's. */
export function assertStrictlyIncreasingCreatedAt(
  rows: readonly { id: string; createdAt: IsoInstant }[],
): void {
  let previous: { id: string; ms: number } | null = null
  for (const row of rows) {
    const ms = instantMs(row.createdAt)
    if (previous !== null && ms <= previous.ms) {
      throw new Error(
        `Seed createdAt must be strictly increasing: "${row.id}" (${row.createdAt}) is not after "${previous.id}"`,
      )
    }
    previous = { id: row.id, ms }
  }
}

/**
 * Clearing sample data restores the placeholder owner only while the demo
 * persona is untouched — D5/D11 parity. "Untouched" means the name is the demo
 * persona and every contact field is either still empty (a household seeded by
 * an older build) or exactly what the seed wrote (decision 6 persona). Any
 * typed value keeps the row, so clearing never drops owner data.
 */
export function planDemoOwnerRestore(
  owner: Pick<Owner, 'name' | 'email' | 'phone' | 'address'>,
): OwnerDraft | null {
  if (owner.name !== demoOwnerPersonaName) {
    return null
  }
  const email = owner.email.trim()
  const phone = owner.phone.trim()
  // `?? ''` keeps a raw fixture row (or a pre-upgrade read) from throwing.
  const address = (owner.address ?? '').trim()
  const isUntouchedContact =
    (email === '' || email === demoOwnerContact.email) &&
    (phone === '' || phone === demoOwnerContact.phone) &&
    (address === '' || address === demoOwnerContact.address)
  return isUntouchedContact ? { name: DEFAULT_OWNER_NAME, email: '', phone: '', address: '' } : null
}
