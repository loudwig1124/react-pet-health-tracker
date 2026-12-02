import { useLiveQuery } from 'dexie-react-hooks'

import { getOwner } from '@/lib/db/repositories/owners'
import type { Owner } from '@/lib/rules/types'

/**
 * The owner row, live. `undefined` while the first read is in flight; the
 * top-nav avatar renders a skeleton then. Any write (Profile) re-renders every
 * mounted surface through Dexie's live query (R10).
 */
export function useOwner(): Owner | undefined {
  return useLiveQuery(() => getOwner(), [], undefined)
}
