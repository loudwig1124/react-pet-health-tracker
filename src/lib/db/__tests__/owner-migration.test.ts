import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'

import { PetHealthDB } from '../db'

/**
 * The v1 → v2 migration fixture (owner decision Q1). A household that stored
 * its owner before `address` existed must open with the address backfilled to
 * `''` and its name/email/phone untouched — no row is rewritten or lost.
 */
const databases: string[] = []

function uniqueName(): string {
  const name = `pet-health-migration-${databases.length}-${Date.now()}`
  databases.push(name)
  return name
}

/** Creates a database exactly as v1 shipped: one `owner` store, no address. */
function openV1WithOwner(name: string, owner: Record<string, unknown>): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    request.onupgradeneeded = () => {
      const database = request.result
      const store = database.createObjectStore('owner', { keyPath: 'id' })
      store.add(owner)
    }
    request.onsuccess = () => {
      request.result.close()
      resolve()
    }
    request.onerror = () => reject(request.error)
  })
}

afterEach(async () => {
  for (const name of databases.splice(0)) {
    await Dexie.delete(name)
  }
})

const V1_OWNER = {
  id: 'owner',
  name: 'Maria Santos',
  email: 'maria@example.com',
  phone: '+63 917 555 0100',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

describe('Dexie v1 → v2 · owner.address backfill (Q1)', () => {
  it('accepts: a v1 owner row survives the upgrade with name/email/phone intact and an empty address', async () => {
    const name = uniqueName()
    await openV1WithOwner(name, V1_OWNER)

    const upgraded = new PetHealthDB(name)
    try {
      await upgraded.open()
      expect(upgraded.verno).toBe(2)

      const owner = await upgraded.owner.get('owner')
      expect(owner).toMatchObject({
        name: 'Maria Santos',
        email: 'maria@example.com',
        phone: '+63 917 555 0100',
        address: '',
      })
      expect(owner?.createdAt).toBe(V1_OWNER.createdAt)
      expect(owner?.updatedAt).toBe(V1_OWNER.updatedAt)

      // The rest of the v1 schema is still there, so boot can use the household.
      expect(await upgraded.pet.count()).toBe(0)
      expect(await upgraded.journal_entry.count()).toBe(0)
    } finally {
      upgraded.close()
    }
  })

  it('accepts: reopening at v2 keeps a stored address instead of resetting it', async () => {
    const name = uniqueName()
    await openV1WithOwner(name, V1_OWNER)

    const first = new PetHealthDB(name)
    await first.open()
    await first.owner.put({
      id: 'owner',
      name: 'Daniel Ludwig',
      email: '',
      phone: '',
      address: '18 Rosario Street, Makati City',
      createdAt: V1_OWNER.createdAt,
      updatedAt: V1_OWNER.updatedAt,
    })
    first.close()

    const reopened = new PetHealthDB(name)
    try {
      await reopened.open()
      expect((await reopened.owner.get('owner'))?.address).toBe('18 Rosario Street, Makati City')
    } finally {
      reopened.close()
    }
  })
})
