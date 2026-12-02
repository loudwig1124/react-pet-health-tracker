import { VaccinationsPage } from './VaccinationsPage'

/** `/vaccinations` — the household dose table (M3). */
export function Component() {
  return <VaccinationsPage />
}

/**
 * Legacy `?pet=` bookmarks (`/<section>?pet=<id>`) redirect to the path scope
 * with a replace, or fall back to this household view with a notice when the
 * pet no longer exists (owner decision Q2).
 */
// oxlint-disable-next-line react/only-export-components -- route modules export a loader by contract
export { legacyPetLoader as loader } from '@/lib/legacy-pet-loader'
