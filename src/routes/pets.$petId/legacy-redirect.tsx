import { Navigate, useParams } from 'react-router'

/**
 * `/pets/:petId/health` and `/pets/:petId/overview` were the old tab/overview
 * deep links. The path is now the scope, so both redirect (replace) to the pet's
 * overview instead of 404ing an existing bookmark.
 */
export function Component() {
  const { petId = '' } = useParams<{ petId: string }>()
  return <Navigate replace to={`/pets/${petId}`} />
}
