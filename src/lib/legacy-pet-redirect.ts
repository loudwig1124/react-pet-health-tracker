/**
 * Legacy `?pet=` deep links → the path scope (owner decision Q2).
 *
 * The query pet scope was removed when the path became the only pet address
 * (decision A), so an old bookmark such as `/vaccinations?pet=<id>` must not
 * silently show the household list as if it were that pet. The section route
 * loaders use this module to redirect to the scoped path; an unknown id is
 * sent to the household view with a visible notice instead of a 404.
 *
 * Pure and React-free so the mapping is unit-testable; the loader in
 * `legacy-pet-loader.ts` does the store lookup and the actual redirect.
 */
import { PETS_PATH, SECTIONS, type SectionKey } from './shell'

/** The notice query key the unknown-id redirect writes (see `LegacyPetNotice`). */
export const LEGACY_PET_NOTICE_PARAM = 'petNotice'

/** The sections that have a `/pets/:id/<section>` sibling. */
const LEGACY_SECTIONS: readonly SectionKey[] = [
  'appointments',
  'vaccinations',
  'records',
  'journal',
]

/**
 * The pet id a legacy link carries, or `null` when the URL has no usable
 * `?pet=` (absent, blank or whitespace-only is not a pet).
 */
export function legacyPetId(search: URLSearchParams): string | null {
  const raw = search.get('pet')
  const trimmed = raw?.trim() ?? ''
  return trimmed === '' ? null : trimmed
}

/**
 * The path-scoped equivalent of a legacy link, or `null` when the path has no
 * pet-scoped sibling (Home, Profile, a scoped path already…). `/pets` is All
 * pets, whose closest equivalent is the pet overview.
 */
export function legacyPetTarget(pathname: string, petId: string): string | null {
  const encoded = encodeURIComponent(petId)
  // Hand-typed and old bookmark URLs may carry a trailing slash. Treat
  // `/vaccinations/` as `/vaccinations` (the `/pets/` case below already does),
  // so a legacy link never falls through to the household view.
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  if (path === PETS_PATH) {
    return `${PETS_PATH}/${encoded}`
  }
  const section = LEGACY_SECTIONS.find(
    (key) => SECTIONS.find((candidate) => candidate.key === key)?.path === path,
  )
  return section === undefined ? null : `${PETS_PATH}/${encoded}/${section}`
}

/**
 * The link's other filters, kept for the destination; only the retired `pet`
 * scope and the internal notice key are dropped.
 */
export function paramsWithoutPet(search: URLSearchParams): string {
  const next = new URLSearchParams(search)
  next.delete('pet')
  next.delete(LEGACY_PET_NOTICE_PARAM)
  return next.toString()
}

/**
 * The household URL for an unknown pet: same section, its filters intact, and
 * the one-shot `?petNotice=<id>` the page turns into a visible notice.
 */
export function legacyPetNoticeHref(
  pathname: string,
  petId: string,
  search: URLSearchParams,
): string {
  const next = new URLSearchParams(search)
  next.delete('pet')
  next.set(LEGACY_PET_NOTICE_PARAM, petId)
  return `${pathname}?${next.toString()}`
}
