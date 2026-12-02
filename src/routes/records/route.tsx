/**
 * `/records` — the read-only, append-only household list (03 §2, 06 M2). The
 * page lives in `./page` and stays inside this lazy chunk, so no table or dialog
 * code reaches the eager shell (D8).
 */
export { RecordsPage as Component } from './page'

/**
 * Legacy `?pet=` bookmarks (`/<section>?pet=<id>`) redirect to the path scope
 * with a replace, or fall back to this household view with a notice when the
 * pet no longer exists (owner decision Q2).
 */
// oxlint-disable-next-line react/only-export-components -- route modules export a loader by contract
export { legacyPetLoader as loader } from '@/lib/legacy-pet-loader'
