/**
 * The shared route loader for the five household destinations (owner decision
 * Q2): a legacy `?pet=<id>` link is the query-era pet scope, so it redirects
 * (replace) to the path-scoped equivalent instead of quietly showing the
 * household view. An id that no longer exists in this household redirects to
 * the same household view with a visible notice — never a 404.
 *
 * The redirect replaces the history entry: React Router pushes by default when
 * a loader redirects during a fresh document load, and the
 * `X-Remix-Replace` header is the router's switch for the replace-navigation
 * mode (see `startRedirectNavigation` in the router). `legacy-pet-loader.test`
 * pins the header and every target.
 */
import { redirect, type LoaderFunctionArgs } from 'react-router'

import { bootDatabase } from './db/boot'
import { getPet } from './db/repositories/pets'
import {
  legacyPetId,
  legacyPetNoticeHref,
  legacyPetTarget,
  paramsWithoutPet,
} from './legacy-pet-redirect'

/**
 * Resolves a legacy request into the URL its browser should land on, or `null`
 * when the link carries no pet scope (the page renders the household view).
 */
export async function resolveLegacyPetRequest(request: Request): Promise<string | null> {
  const url = new URL(request.url)
  const petId = legacyPetId(url.searchParams)
  if (petId === null || legacyPetTarget(url.pathname, petId) === null) {
    // No pet param, or a destination with no scoped sibling: not a pet link.
    return null
  }

  // The root loader boots the database; this child loader may run in parallel
  // with it, and bootDatabase() is memoised, so wait for the opened schema.
  await bootDatabase()
  const pet = await getPet(petId)
  if (pet === undefined) {
    return legacyPetNoticeHref(url.pathname, petId, url.searchParams)
  }

  const target = legacyPetTarget(url.pathname, pet.id)
  if (target === null) {
    return null
  }
  const query = paramsWithoutPet(url.searchParams)
  return query === '' ? target : `${target}?${query}`
}

/** The route loader shared by `/appointments`, `/vaccinations`, … and `/pets`. */
export async function legacyPetLoader({ request }: LoaderFunctionArgs): Promise<null> {
  const target = await resolveLegacyPetRequest(request)
  if (target !== null) {
    throw redirect(target, { headers: { 'X-Remix-Replace': 'true' } })
  }
  return null
}
