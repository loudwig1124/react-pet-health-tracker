import { describe, expect, it } from 'vitest'

import {
  EXPANDED_FROM,
  FORCED_RAIL_BELOW,
  PETS_PATH,
  PROFILE_PATH,
  SECTIONS,
  currentScope,
  isForcedRail,
  isSectionActive,
  parseSidebarPreference,
  petHref,
  resolveSidebarMode,
  sectionHref,
} from '@/lib/shell'

describe('section contract (07 §3.2)', () => {
  it('has exactly the five approved sections in nav order', () => {
    expect(SECTIONS.map((item) => item.label)).toEqual([
      'Home',
      'Appointments',
      'Vaccinations',
      'Health Records',
      'Journal',
    ])
    expect(SECTIONS.map((item) => item.path)).toEqual([
      '/',
      '/appointments',
      '/vaccinations',
      '/records',
      '/journal',
    ])
  })

  it('keeps Profile and All pets outside the section list', () => {
    const paths: readonly string[] = SECTIONS.map((item) => item.path)
    expect(paths).not.toContain(PROFILE_PATH)
    expect(paths).not.toContain(PETS_PATH)
    expect(PROFILE_PATH).toBe('/profile')
    expect(PETS_PATH).toBe('/pets')
  })
})

describe('currentScope — the path is the only pet scope (decision A/1)', () => {
  it('reads the household routes as unscoped', () => {
    expect(currentScope('/')).toEqual({ petId: null, section: 'home' })
    expect(currentScope('/appointments')).toEqual({ petId: null, section: 'appointments' })
    expect(currentScope('/vaccinations')).toEqual({ petId: null, section: 'vaccinations' })
    expect(currentScope('/records')).toEqual({ petId: null, section: 'records' })
    expect(currentScope('/journal')).toEqual({ petId: null, section: 'journal' })
    expect(currentScope('/pets')).toEqual({ petId: null, section: null })
    expect(currentScope('/profile')).toEqual({ petId: null, section: null })
  })

  it('reads the pet overview and every scoped section', () => {
    expect(currentScope('/pets/bella')).toEqual({ petId: 'bella', section: null })
    expect(currentScope('/pets/bella/appointments')).toEqual({
      petId: 'bella',
      section: 'appointments',
    })
    expect(currentScope('/pets/bella/vaccinations')).toEqual({
      petId: 'bella',
      section: 'vaccinations',
    })
    expect(currentScope('/pets/bella/records')).toEqual({ petId: 'bella', section: 'records' })
    expect(currentScope('/pets/bella/journal')).toEqual({ petId: 'bella', section: 'journal' })
  })

  it('ignores unknown sections instead of inventing scope', () => {
    expect(currentScope('/pets/bella/health')).toEqual({ petId: 'bella', section: null })
    expect(currentScope('/pets/bella/nonsense')).toEqual({ petId: 'bella', section: null })
    expect(currentScope('/pets//vaccinations')).toEqual({ petId: null, section: null })
    expect(currentScope('/pets/bella/')).toEqual({ petId: 'bella', section: null })
    expect(currentScope('/unknown')).toEqual({ petId: null, section: null })
  })
})

describe('sectionHref — one nav item, two scopes', () => {
  it('Home always clears the selection', () => {
    expect(sectionHref('home', null)).toBe('/')
    expect(sectionHref('home', 'bella')).toBe('/')
  })

  it('targets the household route without a selection', () => {
    expect(sectionHref('appointments', null)).toBe('/appointments')
    expect(sectionHref('vaccinations', null)).toBe('/vaccinations')
    expect(sectionHref('records', null)).toBe('/records')
    expect(sectionHref('journal', null)).toBe('/journal')
  })

  it('targets the scoped route with a selection', () => {
    expect(sectionHref('appointments', 'bella')).toBe('/pets/bella/appointments')
    expect(sectionHref('vaccinations', 'bella')).toBe('/pets/bella/vaccinations')
    expect(sectionHref('records', 'bella')).toBe('/pets/bella/records')
    expect(sectionHref('journal', 'bella')).toBe('/pets/bella/journal')
  })
})

describe('petHref — sidebar rows (decisions 2 and 3)', () => {
  it('sends the active pet back to its overview', () => {
    expect(petHref('bella', { section: 'vaccinations', activePetId: 'bella' })).toBe('/pets/bella')
    expect(petHref('bella', { section: null, activePetId: 'bella' })).toBe('/pets/bella')
  })

  it('keeps the section when switching to another pet on a scoped path', () => {
    expect(petHref('miso', { section: 'vaccinations', activePetId: 'bella' })).toBe(
      '/pets/miso/vaccinations',
    )
    // A household section has no selected pet: the click selects, so the pet
    // opens on its overview (07 §3.2 rule 3).
    expect(petHref('miso', { section: 'records', activePetId: null })).toBe('/pets/miso')
  })

  it('opens the overview when the current path has no section', () => {
    expect(petHref('miso', { section: null, activePetId: 'bella' })).toBe('/pets/miso')
    expect(petHref('miso', { section: null, activePetId: null })).toBe('/pets/miso')
  })

  it('treats the household Home section as no pet section', () => {
    expect(petHref('miso', { section: 'home', activePetId: null })).toBe('/pets/miso')
  })
})

describe('isSectionActive — aria-current and the visible indicator', () => {
  it('reads Home as active on the household home and the pet overview', () => {
    expect(isSectionActive('home', '/')).toBe(true)
    expect(isSectionActive('home', '/pets/bella')).toBe(true)
    expect(isSectionActive('home', '/pets')).toBe(false)
    expect(isSectionActive('home', '/appointments')).toBe(false)
  })

  it('marks only the matching scoped or household section', () => {
    expect(isSectionActive('appointments', '/appointments')).toBe(true)
    expect(isSectionActive('appointments', '/pets/bella/appointments')).toBe(true)
    expect(isSectionActive('appointments', '/pets/bella/vaccinations')).toBe(false)
    expect(isSectionActive('records', '/records')).toBe(true)
    expect(isSectionActive('records', '/pets/bella/records')).toBe(true)
    expect(isSectionActive('journal', '/journal')).toBe(true)
    expect(isSectionActive('journal', '/')).toBe(false)
  })
})

describe('sidebar collapse rule (03 §1)', () => {
  it('is expanded at 1440 and still expanded at the 1024 floor', () => {
    expect(resolveSidebarMode(1440, 'auto')).toBe('expanded')
    expect(resolveSidebarMode(1024, 'auto')).toBe('expanded')
    expect(resolveSidebarMode(1100, 'auto')).toBe('expanded')
    expect(resolveSidebarMode(1279, 'auto')).toBe('expanded')
  })

  it('forces the rail below 1024 whatever the preference', () => {
    expect(FORCED_RAIL_BELOW).toBe(1024)
    expect(isForcedRail(900)).toBe(true)
    expect(resolveSidebarMode(900, 'auto')).toBe('rail')
    expect(resolveSidebarMode(1023, 'rail')).toBe('rail')
  })

  it('collapses only on request, at any width above the floor', () => {
    expect(EXPANDED_FROM).toBe(FORCED_RAIL_BELOW)
    expect(resolveSidebarMode(1200, 'auto')).toBe('expanded')
    expect(resolveSidebarMode(1200, 'rail')).toBe('rail')
  })

  it('honours the persisted collapse preference at every width it allows', () => {
    expect(resolveSidebarMode(1440, 'rail')).toBe('rail')
    expect(resolveSidebarMode(1440, 'auto')).toBe('expanded')
  })

  it('parses only the two known stored preferences', () => {
    expect(parseSidebarPreference('rail')).toBe('rail')
    expect(parseSidebarPreference('auto')).toBe('auto')
    expect(parseSidebarPreference(null)).toBe('auto')
    expect(parseSidebarPreference('garbage')).toBe('auto')
  })
})
