/**
 * Shell contract shared by the pets sidebar, the contextual top nav and the
 * content column.
 *
 * Pure and React-free so the navigation model, the pet scope and the responsive
 * collapse rule are unit-testable (07 §3.2):
 *
 *   ≥1024 px  expanded unless the user collapsed it
 *   <1024     rail forced — never overlays or hides the nav
 *
 * The path is the only pet scope (decision A):
 *
 *   `/`                                 household home (scope cleared)
 *   `/appointments` … `/journal`        household section
 *   `/pets`                             all pets (management page, no scope)
 *   `/pets/:petId`                      that pet's overview
 *   `/pets/:petId/<section>`            that pet's section
 */

/** The five top-nav sections, in nav order. */
export const SECTIONS = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'appointments', label: 'Appointments', path: '/appointments' },
  { key: 'vaccinations', label: 'Vaccinations', path: '/vaccinations' },
  { key: 'records', label: 'Health Records', path: '/records' },
  { key: 'journal', label: 'Journal', path: '/journal' },
] as const

export type Section = (typeof SECTIONS)[number]
export type SectionKey = Section['key']

/** All pets is the pet-management page, not a nav destination. */
export const PETS_PATH = '/pets'
/** Profile is reached from the avatar, never from the sidebar (decision B). */
export const PROFILE_PATH = '/profile'

const SECTION_KEYS = SECTIONS.map((section) => section.key)

export function isSectionKey(value: string | null | undefined): value is SectionKey {
  return (
    value !== null && value !== undefined && (SECTION_KEYS as readonly string[]).includes(value)
  )
}

/** The section a top-nav item represents, for labels and document titles. */
export function sectionLabel(section: SectionKey): string {
  return SECTIONS.find((candidate) => candidate.key === section)?.label ?? 'Home'
}

/* ------------------------------------------------------------------- scope */

export interface Scope {
  /** `null` = household-wide (no pet selected). */
  petId: string | null
  /** `null` = the pet overview, All pets, Profile or a 404 — no section identity. */
  section: SectionKey | null
}

const PETS_PREFIX = `${PETS_PATH}/`

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

/**
 * Resolves the selected pet and section from a pathname. `/pets/:id` is the pet
 * overview, so it carries a pet but no section; Home is a section only on `/`.
 */
export function currentScope(pathname: string): Scope {
  if (!pathname.startsWith(PETS_PREFIX)) {
    const section = SECTIONS.find((candidate) => candidate.path === pathname)?.key ?? null
    return { petId: null, section }
  }

  // Slice rather than filter: a doubled slash must not shift the pet id into
  // the section slot (`/pets//vaccinations` is not a scoped route).
  const [petSegment = '', sectionSegment] = pathname.slice(PETS_PREFIX.length).split('/')
  if (petSegment === '') {
    return { petId: null, section: null }
  }
  return {
    petId: safeDecode(petSegment),
    section: isSectionKey(sectionSegment) ? sectionSegment : null,
  }
}

/**
 * One nav item, two scopes: Home always clears the selection (decision 1); the
 * other four keep the selected pet when there is one.
 */
export function sectionHref(section: SectionKey, petId: string | null): string {
  if (section === 'home') {
    return '/'
  }
  return petId === null ? `/${section}` : `${PETS_PATH}/${petId}/${section}`
}

/**
 * A sidebar pet row (07 §3.2 rule 3): the active pet goes to its overview
 * (decision 2); any other pet keeps the section **only while a pet is
 * selected** (a scoped path). From a household section the reader has not
 * chosen a pet yet, so the row opens that pet's overview; `home` is the
 * household home section, never a pet section.
 */
export function petHref(
  petId: string,
  { section, activePetId }: { section: SectionKey | null; activePetId: string | null },
): string {
  if (petId === activePetId || section === null || section === 'home' || activePetId === null) {
    return `${PETS_PATH}/${petId}`
  }
  return `${PETS_PATH}/${petId}/${section}`
}

/**
 * The aria-current/visual-indicator rule. Home reads active on `/` and on a pet
 * overview, because the overview is the pet's home (07 §3.2 rule 5); `/pets`
 * (All pets) is its own management page and never marks a nav item.
 */
export function isSectionActive(section: SectionKey, pathname: string): boolean {
  const scope = currentScope(pathname)
  if (section === 'home') {
    return pathname === '/' || (scope.petId !== null && scope.section === null)
  }
  return scope.section === section
}

/* ------------------------------------------------------------ sidebar mode */

export const FORCED_RAIL_BELOW = 1024
/** The sidebar is expanded by default from this width up; only the user's own
 * choice ('rail', persisted) collapses it. Below FORCED_RAIL_BELOW it is forced. */
export const EXPANDED_FROM = FORCED_RAIL_BELOW

export type SidebarPreference = 'auto' | 'rail'
export type SidebarMode = 'expanded' | 'rail'

/**
 * Resolves the rendered sidebar mode: forced rail under 1024 px, otherwise the
 * user's persisted choice (expanded unless they collapsed it).
 */
export function resolveSidebarMode(
  viewportWidth: number,
  preference: SidebarPreference,
): SidebarMode {
  if (viewportWidth < FORCED_RAIL_BELOW) {
    return 'rail'
  }
  return preference === 'rail' ? 'rail' : 'expanded'
}

/** True when the rail is forced by the viewport and cannot be expanded. */
export function isForcedRail(viewportWidth: number): boolean {
  return viewportWidth < FORCED_RAIL_BELOW
}

export const SIDEBAR_PREFERENCE_STORAGE_KEY = 'pet-health.sidebar.v1'

export function parseSidebarPreference(raw: string | null | undefined): SidebarPreference {
  return raw === 'rail' ? 'rail' : 'auto'
}
