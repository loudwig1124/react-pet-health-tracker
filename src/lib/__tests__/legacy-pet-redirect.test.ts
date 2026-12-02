import { describe, expect, it } from 'vitest'

import {
  LEGACY_PET_NOTICE_PARAM,
  legacyPetId,
  legacyPetNoticeHref,
  legacyPetTarget,
  paramsWithoutPet,
} from '@/lib/legacy-pet-redirect'

describe('legacy ?pet= links → the path scope (Q2)', () => {
  it('accepts: reads the pet id and ignores absent or blank values', () => {
    expect(legacyPetId(new URLSearchParams('pet=demo-pet-bella'))).toBe('demo-pet-bella')
    expect(legacyPetId(new URLSearchParams('pet=%20%20'))).toBeNull()
    expect(legacyPetId(new URLSearchParams('pet='))).toBeNull()
    expect(legacyPetId(new URLSearchParams('status=upcoming'))).toBeNull()
  })

  it('accepts: every household section maps to its scoped sibling', () => {
    expect(legacyPetTarget('/appointments', 'p1')).toBe('/pets/p1/appointments')
    expect(legacyPetTarget('/vaccinations', 'p1')).toBe('/pets/p1/vaccinations')
    expect(legacyPetTarget('/records', 'p1')).toBe('/pets/p1/records')
    expect(legacyPetTarget('/journal', 'p1')).toBe('/pets/p1/journal')
    // All pets has no scoped section; the pet overview is the closest match.
    expect(legacyPetTarget('/pets', 'p1')).toBe('/pets/p1')
  })

  it('accepts: a trailing slash maps like its canonical form', () => {
    expect(legacyPetTarget('/vaccinations/', 'p1')).toBe('/pets/p1/vaccinations')
    expect(legacyPetTarget('/records/', 'p1')).toBe('/pets/p1/records')
    expect(legacyPetTarget('/pets/', 'p1')).toBe('/pets/p1')
    expect(legacyPetTarget('/', 'p1')).toBeNull()
  })

  it('rejects: paths with no pet-scoped sibling have no redirect target', () => {
    expect(legacyPetTarget('/', 'p1')).toBeNull()
    expect(legacyPetTarget('/profile', 'p1')).toBeNull()
    expect(legacyPetTarget('/pets/p1/vaccinations', 'p1')).toBeNull()
  })

  it('accepts: keeps the other filters and drops only the retired pet scope', () => {
    expect(paramsWithoutPet(new URLSearchParams('pet=p1&status=upcoming&sort=due'))).toBe(
      'status=upcoming&sort=due',
    )
    expect(paramsWithoutPet(new URLSearchParams('pet=p1'))).toBe('')
    expect(paramsWithoutPet(new URLSearchParams('pet=p1&petNotice=old'))).toBe('')
  })

  it('accepts: an unknown id becomes a notice URL on the same household section', () => {
    expect(LEGACY_PET_NOTICE_PARAM).toBe('petNotice')
    expect(legacyPetNoticeHref('/records', 'gone', new URLSearchParams('pet=gone'))).toBe(
      '/records?petNotice=gone',
    )
    expect(
      legacyPetNoticeHref('/vaccinations', 'gone', new URLSearchParams('pet=gone&status=overdue')),
    ).toBe('/vaccinations?status=overdue&petNotice=gone')
    expect(legacyPetNoticeHref('/pets', 'gone', new URLSearchParams('pet=gone'))).toBe(
      '/pets?petNotice=gone',
    )
  })

  it('rejects: a pet id is encoded rather than concatenated raw', () => {
    expect(legacyPetTarget('/vaccinations', 'a/b')).toBe('/pets/a%2Fb/vaccinations')
  })
})
