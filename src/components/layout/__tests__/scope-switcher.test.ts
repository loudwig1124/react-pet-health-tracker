/**
 * Plan 13: the pet dropdown is a scope switch, not a picker. Choosing a pet
 * keeps the current section (`/vaccinations` → `/pets/<id>/vaccinations`), and
 * choosing Household goes back to the household route for that same section.
 * One pure function, so a section added later cannot drift into a component.
 */
import { describe, expect, it } from 'vitest'

import { scopeSwitchHref } from '@/components/layout/ScopeSwitcher'

describe('scopeSwitchHref — Household ↔ pet keeps the section', () => {
  it('opens every household section at the chosen pet', () => {
    expect(scopeSwitchHref('/appointments', 'bella')).toBe('/pets/bella/appointments')
    expect(scopeSwitchHref('/vaccinations', 'bella')).toBe('/pets/bella/vaccinations')
    expect(scopeSwitchHref('/records', 'bella')).toBe('/pets/bella/records')
    expect(scopeSwitchHref('/journal', 'bella')).toBe('/pets/bella/journal')
  })

  it('treats Home as the pet overview, because Home is the household home', () => {
    expect(scopeSwitchHref('/', 'bella')).toBe('/pets/bella')
  })

  it('returns every scoped section to its household route', () => {
    expect(scopeSwitchHref('/pets/bella/appointments', null)).toBe('/appointments')
    expect(scopeSwitchHref('/pets/bella/vaccinations', null)).toBe('/vaccinations')
    expect(scopeSwitchHref('/pets/bella/records', null)).toBe('/records')
    expect(scopeSwitchHref('/pets/bella/journal', null)).toBe('/journal')
    // The pet overview has no household sibling: Household home is `/`.
    expect(scopeSwitchHref('/pets/bella', null)).toBe('/')
  })

  it('swaps the pet without losing the section', () => {
    expect(scopeSwitchHref('/pets/bella/vaccinations', 'miso')).toBe('/pets/miso/vaccinations')
    expect(scopeSwitchHref('/pets/bella', 'miso')).toBe('/pets/miso')
    expect(scopeSwitchHref('/', 'miso')).toBe('/pets/miso')
  })

  it('is idempotent for the pet already in scope', () => {
    expect(scopeSwitchHref('/pets/bella/records', 'bella')).toBe('/pets/bella/records')
    expect(scopeSwitchHref('/', null)).toBe('/')
  })

  it('tolerates a trailing slash, like the band model does', () => {
    expect(scopeSwitchHref('/vaccinations/', 'bella')).toBe('/pets/bella/vaccinations')
    expect(scopeSwitchHref('/pets/bella/journal/', null)).toBe('/journal')
  })

  it('lands a pet on its overview from the section-less pages', () => {
    expect(scopeSwitchHref('/pets', 'bella')).toBe('/pets/bella')
    expect(scopeSwitchHref('/profile', 'bella')).toBe('/pets/bella')
    expect(scopeSwitchHref('/settings', 'bella')).toBe('/pets/bella')
  })

  it('lands Household home from the section-less pages', () => {
    expect(scopeSwitchHref('/pets', null)).toBe('/')
    expect(scopeSwitchHref('/profile', null)).toBe('/')
    expect(scopeSwitchHref('/settings', null)).toBe('/')
  })
})
