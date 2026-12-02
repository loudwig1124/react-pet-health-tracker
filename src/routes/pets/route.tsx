/**
 * `/pets` — the sortable household table (03 §3, 06 M2). The lazy boundary is
 * this module, so the table, dialogs and TanStack code stay out of the eager
 * shell (D8); the page itself lives in `./page`.
 */
export { PetsPage as Component } from './page'

/**
 * Legacy `?pet=` bookmarks (`/<section>?pet=<id>`) redirect to the path scope
 * with a replace, or fall back to this household view with a notice when the
 * pet no longer exists (owner decision Q2).
 */
// oxlint-disable-next-line react/only-export-components -- route modules export a loader by contract
export { legacyPetLoader as loader } from '@/lib/legacy-pet-loader'
