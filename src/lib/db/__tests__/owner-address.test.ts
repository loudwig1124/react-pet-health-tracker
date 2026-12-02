import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'

import { db } from '../db'
import { ensureOwner, getOwner, saveOwner } from '../repositories/owners'
import { ownerDraftSchema, ownerSchema } from '../schema'
import { resetDatabaseBeforeEach } from './test-utils'

resetDatabaseBeforeEach()

const NOW = new Date('2026-03-02T09:00:00.000Z')
const SEED_ISO = NOW.toISOString()
const BASE_DRAFT = {
  name: 'Daniel Ludwig',
  email: 'daniel@example.com',
  phone: '+63 917 555 0142',
  address: '18 Rosario Street, Barangay Poblacion, Makati City 1210',
}

describe('owner address (Q1) · the fifth owner attribute', () => {
  it('accepts: the address round-trips through the write path and the live row', async () => {
    await saveOwner(BASE_DRAFT, NOW)
    expect((await getOwner())?.address).toBe(
      '18 Rosario Street, Barangay Poblacion, Makati City 1210',
    )
  })

  it('accepts: an empty address is allowed and the value is trimmed', async () => {
    await saveOwner({ ...BASE_DRAFT, address: '   ' }, NOW)
    expect((await getOwner())?.address).toBe('')

    await saveOwner({ ...BASE_DRAFT, address: '  12 Calle Verde  ' }, NOW)
    expect((await getOwner())?.address).toBe('12 Calle Verde')
  })

  it('accepts: saving the other fields keeps the stored address', async () => {
    await saveOwner(BASE_DRAFT, NOW)
    const stored = await getOwner()
    await saveOwner({ ...BASE_DRAFT, name: 'Dana Ludwig', address: stored?.address ?? '' }, NOW)
    expect(await getOwner()).toMatchObject({
      name: 'Dana Ludwig',
      email: BASE_DRAFT.email,
      phone: BASE_DRAFT.phone,
      address: BASE_DRAFT.address,
    })
  })

  it('rejects: an address longer than 200 characters never reaches the row', async () => {
    expect(ownerDraftSchema.safeParse({ ...BASE_DRAFT, address: 'x'.repeat(201) }).success).toBe(
      false,
    )
    await expect(saveOwner({ ...BASE_DRAFT, address: 'x'.repeat(201) }, NOW)).rejects.toThrow(
      /address/i,
    )
  })

  it('rejects: a stored owner row without the address field is invalid for v2', () => {
    const row = {
      id: 'owner',
      name: BASE_DRAFT.name,
      email: BASE_DRAFT.email,
      phone: BASE_DRAFT.phone,
      createdAt: SEED_ISO,
      updatedAt: SEED_ISO,
    }
    expect(ownerSchema.safeParse(row).success).toBe(false)
    expect(ownerSchema.safeParse({ ...row, address: '' }).success).toBe(true)
  })

  it('accepts: the boot guarantee creates the owner row with an empty address', async () => {
    const owner = await ensureOwner(NOW)
    expect(owner.address).toBe('')
    expect(await db.owner.count()).toBe(1)
  })
})
