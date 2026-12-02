import { useLocation } from 'react-router'

import { LEGACY_PET_NOTICE_PARAM } from '@/lib/legacy-pet-redirect'

/**
 * The unknown-pet notice an old `?pet=` link leaves behind (Q2). The loader
 * redirects the household view to `?petNotice=<id>`; this hook reads it.
 *
 * `useLocation` rather than `useLoaderData` on purpose: the section pages are
 * also unit-tested under a plain `MemoryRouter`, and the notice must not make
 * those renders depend on a data router.
 */
export function useLegacyPetNotice(): string | null {
  const location = useLocation()
  const petId = new URLSearchParams(location.search).get(LEGACY_PET_NOTICE_PARAM)
  return petId === null || petId.trim() === '' ? null : petId
}
