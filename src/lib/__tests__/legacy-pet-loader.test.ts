import type { LoaderFunctionArgs } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import { createPet } from '@/lib/db/repositories/pets'
import { legacyPetLoader, resolveLegacyPetRequest } from '@/lib/legacy-pet-loader'
import { resetDatabaseForTests } from '@/test/db-utils'

const NOW = new Date('2026-03-02T09:00:00.000Z')

function request(path: string): Request {
  return new Request(`http://localhost${path}`)
}

async function makePet(): Promise<string> {
  const pet = await createPet(
    {
      name: 'Bella',
      species: 'Dog',
      breed: 'Golden Retriever mix',
      sex: 'female',
      dateOfBirth: '2021-05-01',
      weightKg: 12.4,
      microchip: null,
    },
    NOW,
  )
  return pet.id
}

async function runLoader(path: string): Promise<Response | null> {
  const args = { request: request(path), params: {}, context: {} } as unknown as LoaderFunctionArgs
  try {
    await legacyPetLoader(args)
    return null
  } catch (cause) {
    return cause instanceof Response ? cause : null
  }
}

beforeEach(async () => {
  await resetDatabaseForTests()
})

describe('legacy ?pet= redirect loader (Q2)', () => {
  it('accepts: a known pet replaces the legacy URL with the scoped section', async () => {
    const petId = await makePet()

    expect(await resolveLegacyPetRequest(request(`/vaccinations?pet=${petId}`))).toBe(
      `/pets/${petId}/vaccinations`,
    )

    const response = await runLoader(`/vaccinations?pet=${petId}`)
    expect(response).not.toBeNull()
    expect(response?.status).toBe(302)
    expect(response?.headers.get('Location')).toBe(`/pets/${petId}/vaccinations`)
    // Replace, not push: a fresh load of a legacy bookmark must not leave the
    // dead query URL as a history entry that loops through the redirect again.
    expect(response?.headers.get('X-Remix-Replace')).toBe('true')
  })

  it('accepts: /pets?pet=<id> opens that pet and keeps the other filters', async () => {
    const petId = await makePet()

    expect(await resolveLegacyPetRequest(request(`/pets?pet=${petId}&sort=name`))).toBe(
      `/pets/${petId}?sort=name`,
    )
  })

  it('accepts: an unknown pet id redirects to the household view with a notice', async () => {
    expect(await resolveLegacyPetRequest(request('/appointments?pet=demo-pet-missing'))).toBe(
      '/appointments?petNotice=demo-pet-missing',
    )
    // The notice keeps the link's own filters, minus the retired pet scope.
    expect(
      await resolveLegacyPetRequest(request('/records?pet=demo-pet-missing&sort=recordedOn')),
    ).toBe('/records?sort=recordedOn&petNotice=demo-pet-missing')

    const response = await runLoader('/appointments?pet=demo-pet-missing')
    expect(response?.headers.get('Location')).toBe('/appointments?petNotice=demo-pet-missing')
    expect(response?.headers.get('X-Remix-Replace')).toBe('true')
  })

  it('accepts: links without a pet param render the household view untouched', async () => {
    expect(await resolveLegacyPetRequest(request('/records?sort=recordedOn'))).toBeNull()
    expect(await resolveLegacyPetRequest(request('/journal?pet=%20'))).toBeNull()
    expect(await runLoader('/records?sort=recordedOn')).toBeNull()
  })

  it('rejects: a legacy param on a path without a scoped sibling is ignored, not misrouted', async () => {
    expect(await resolveLegacyPetRequest(request('/profile?pet=someone'))).toBeNull()
  })
})
