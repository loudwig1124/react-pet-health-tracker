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

/* ------------------------------------------------------------- title band */

/**
 * The shell now prints the page heading in the band (nav 01, owner decision
 * 2026-12-02): the band owns the only `h1`, the current section is promoted into
 * it (household routes) or above the pet's name (scoped routes), and the
 * surviving siblings fill the nav row. So "Home" prints once and no nav item is
 * ever the current page.
 *
 * Kept pure and React-free so the model is unit-tested without a DOM; the band
 * component only resolves the live pet read and renders.
 */
export interface BandPet {
  id: string
  name: string
  species: string
  breed: string | null
}

export interface BandModel {
  /** The page identity, printed as the single `h1` (`page-title`). */
  title: string
  /**
   * The scope line (`page-section`): `Household · N pets` on household routes;
   * on a pet path it is the breadcrumb's household label (`Household`, a link
   * home) — never the pet descriptor or the current section.
   */
  overline: string
  /**
   * The pet name after the breadcrumb separator (`Household › Bella`) on pet
   * paths; `null` everywhere else. The section is not repeated there — the nav
   * marks it.
   */
  breadcrumbPet: string | null
  /**
   * The current section, or null off-section. It is promoted into the h1 on a
   * household route (and leaves the nav); on a pet path the h1 is the pet, so
   * the section stays in the nav and is marked there.
   */
  section: SectionKey | null
  /**
   * The links the band renders. nav 02 has no visible title, so the current
   * section always stays in the row and is marked there — all five on every
   * route (the sr-only h1 carries the page identity instead).
   */
  navSections: readonly SectionKey[]
  /** The pet the path scopes to, when the household still has it. */
  pet: BandPet | null
  /** The path names a pet the household no longer has. */
  missingPet: boolean
  documentTitle: string
}

function householdLine(pets: readonly BandPet[] | undefined): string {
  if (pets === undefined) {
    return 'Household'
  }
  if (pets.length === 0) {
    return 'Household · no pets'
  }
  return `Household · ${pets.length} ${pets.length === 1 ? 'pet' : 'pets'}`
}

function staticTitle(pathname: string): string {
  if (pathname === PETS_PATH) {
    return 'All pets'
  }
  if (pathname === PROFILE_PATH) {
    return 'Profile'
  }
  return 'Page not found'
}

/**
 * The one band model for a path: title/overline, the current section that must
 * leave the nav, the four (or five, off-section) siblings, and document.title.
 * `pets === undefined` is "the live read has not landed"; a `petId` that is not
 * in the read is the deleted-pet state, never a made-up name.
 */
export function bandModel(pathname: string, pets: readonly BandPet[] | undefined): BandModel {
  // A trailing slash is the same destination; the scope rule only knows the
  // canonical form.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/u, '') : pathname
  const scope = currentScope(path)
  const section = SECTIONS.find((candidate) => isSectionActive(candidate.key, path))?.key ?? null
  const pet = scope.petId === null ? null : (pets?.find((row) => row.id === scope.petId) ?? null)
  const missingPet = scope.petId !== null && pets !== undefined && pet === null
  const onPetPath = scope.petId !== null

  let title: string
  if (pet !== null) {
    title = pet.name
  } else if (missingPet) {
    title = 'Pet not found'
  } else if (onPetPath) {
    // The pet read has not landed yet: keep the band honest, never a name.
    title = 'PetLog'
  } else if (section !== null) {
    title = sectionLabel(section)
  } else {
    title = staticTitle(path)
  }

  let overline: string
  let breadcrumbPet: string | null = null
  if (pet !== null) {
    // Plan §1d: the overline is a breadcrumb on pet paths — `Household › Bella`
    // — not the pet descriptor (that lives in the pet's About card) and not the
    // section (the nav marks it). `Household` is the link's visible label.
    overline = 'Household'
    breadcrumbPet = pet.name
  } else if (missingPet) {
    overline = 'Pets'
  } else if (onPetPath || section !== null || path === PETS_PATH || path === PROFILE_PATH) {
    overline = householdLine(pets)
  } else {
    overline = '404'
  }

  const documentTitle =
    pet !== null && scope.section !== null
      ? `${pet.name} — ${sectionLabel(scope.section)} · PetLog`
      : `${pet?.name ?? title} · PetLog`

  return {
    title,
    overline,
    breadcrumbPet,
    section,
    // nav 02 (plan §1b): no visible title, so the current section never leaves
    // the row — all five are always present and the current one carries the mark.
    navSections: SECTIONS.map((candidate) => candidate.key),
    pet,
    missingPet,
    documentTitle,
  }
}

/* ------------------------------------------------------------ sidebar mode */

export const FORCED_RAIL_BELOW = 1024
/** The sidebar is expanded by default from this width up; only the user's own
 * choice ('rail', persisted) collapses it. Below FORCED_RAIL_BELOW it is forced. */
export const EXPANDED_FROM = FORCED_RAIL_BELOW

/**
 * D1 steps the expanded column instead of collapsing it at 1024 (owner
 * revision): 280 px once there is room for it, 248 px on the 1024–1279 band so
 * the content keeps ≥776 px and the 7-column table does not clip.
 */
export const SIDEBAR_WIDE_FROM = 1280
export const SIDEBAR_WIDTH_WIDE = 280
export const SIDEBAR_WIDTH_MID = 248

export function sidebarWidth(viewportWidth: number): number {
  return viewportWidth >= SIDEBAR_WIDE_FROM ? SIDEBAR_WIDTH_WIDE : SIDEBAR_WIDTH_MID
}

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
