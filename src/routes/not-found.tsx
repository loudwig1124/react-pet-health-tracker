import { Link } from 'react-router'

import { HiddenPageTitle } from '@/components/layout/PageToolbar'
import { Button } from '@/components/ui/button'

/** 404 inside the shell (03 §1: unknown paths keep the sidebar reachable). */
export function Component() {
  return (
    <div data-testid="not-found" className="mx-auto max-w-xl py-16 text-center">
      {/* The band prints "404" (overline); the route owns "Page not found". */}
      <HiddenPageTitle>Page not found</HiddenPageTitle>
      <p className="text-body text-muted-foreground">
        That address is not part of PetLog. Use the top nav or head back to Home.
      </p>
      <div className="mt-6 flex justify-center">
        <Button asChild>
          <Link to="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  )
}
