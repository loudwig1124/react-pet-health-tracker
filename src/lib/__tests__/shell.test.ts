import { describe, expect, it } from 'vitest'

import {
  EXPANDED_FROM,
  FORCED_RAIL_BELOW,
  PETS_PATH,
  PROFILE_PATH,
  SECTIONS,
  bandModel,
  currentScope,
  isForcedRail,
  isSectionActive,
  parseSidebarPreference,
  petHref,
  resolveSidebarMode,
  sectionHref,
  sidebarWidth,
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

/* --------------------------------------------------------------- the band */

const HOUSEHOLD = [
  { id: 'bella', name: 'Bella', species: 'Dog', breed: 'Golden Retriever mix' },
  { id: 'miso', name: 'Miso', species: 'Cat', breed: null },
] as const

describe('bandModel — the band (nav 02 since the 2026-12-03 pivot)', () => {
  it('prints the household section as the sr-only h1 and keeps it in the nav', () => {
    const band = bandModel('/', HOUSEHOLD)
    expect(band.title).toBe('Home')
    expect(band.overline).toBe('Household · 2 pets')
    expect(band.section).toBe('home')
    expect(band.navSections).toEqual(['home', 'appointments', 'vaccinations', 'records', 'journal'])
    expect(band.documentTitle).toBe('Home · PetLog')
  })

  it('breadcrumbs a pet path and keeps all five sections in the nav', () => {
    const band = bandModel('/pets/bella/vaccinations', HOUSEHOLD)
    expect(band.title).toBe('Bella')
    // Plan §1d: `Household › Bella` — the household half is the link's label,
    // the pet name is plain text; the section is not repeated there.
    expect(band.overline).toBe('Household')
    expect(band.breadcrumbPet).toBe('Bella')
    expect(band.section).toBe('vaccinations')
    expect(band.navSections).toEqual(['home', 'appointments', 'vaccinations', 'records', 'journal'])
    expect(band.documentTitle).toBe('Bella — Vaccinations · PetLog')
  })

  it('keeps every section in the nav so the current one can carry the mark', () => {
    for (const section of SECTIONS) {
      const band = bandModel(section.path, HOUSEHOLD)
      expect(band.title).toBe(section.label)
      expect(band.navSections).toContain(section.key)
      expect(band.navSections).toHaveLength(5)
    }
  })

  it('breadcrumbs the pet overview and keeps the first slot in the nav there', () => {
    const band = bandModel('/pets/bella', HOUSEHOLD)
    expect(band.title).toBe('Bella')
    expect(band.overline).toBe('Household')
    expect(band.breadcrumbPet).toBe('Bella')
    expect(band.section).toBe('home')
    // The first slot stays in the row to carry the Overview marker.
    expect(band.navSections).toContain('home')
    expect(band.navSections).toHaveLength(5)
    expect(band.documentTitle).toBe('Bella · PetLog')
  })

  it('keeps every other destination title and gives the 404 the band too', () => {
    const pets = bandModel('/pets', HOUSEHOLD)
    expect(pets.title).toBe('All pets')
    expect(pets.overline).toBe('Household · 2 pets')
    expect(pets.breadcrumbPet).toBeNull()
    expect(pets.navSections).toHaveLength(5)
    expect(pets.documentTitle).toBe('All pets · PetLog')

    const profile = bandModel('/profile', HOUSEHOLD)
    expect(profile.title).toBe('Profile')

    const missing = bandModel('/settings', HOUSEHOLD)
    expect(missing.title).toBe('Page not found')
    expect(missing.overline).toBe('404')
  })

  it('never invents a pet: a deleted id reads Pet not found, a loading read keeps the id', () => {
    const gone = bandModel('/pets/ghost', HOUSEHOLD)
    expect(gone.missingPet).toBe(true)
    expect(gone.title).toBe('Pet not found')
    expect(gone.breadcrumbPet).toBeNull()

    const loading = bandModel('/pets/bella', undefined)
    expect(loading.missingPet).toBe(false)
    expect(loading.pet).toBeNull()
    expect(loading.title).toBe('PetLog')
  })

  it('pluralises the household line without a pet count when the read has not landed', () => {
    expect(bandModel('/', []).overline).toBe('Household · no pets')
    expect(
      bandModel('/', [{ id: 'solo', name: 'Solo', species: 'Dog', breed: null }]).overline,
    ).toBe('Household · 1 pet')
    expect(bandModel('/', undefined).overline).toBe('Household')
  })
})

describe('sidebarWidth — the stepped D1 column (owner revision: no collapse at 1024)', () => {
  it('is 280 px from 1280 and 248 px at the 1024 floor', () => {
    expect(sidebarWidth(1440)).toBe(280)
    expect(sidebarWidth(1280)).toBe(280)
    expect(sidebarWidth(1279)).toBe(248)
    expect(sidebarWidth(1024)).toBe(248)
    expect(sidebarWidth(900)).toBe(248)
  })
})
