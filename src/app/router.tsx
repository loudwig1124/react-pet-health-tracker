import { createBrowserRouter, type RouteObject } from 'react-router'

import { AppShell } from '@/components/layout/AppShell'
import { bootDatabase } from '@/lib/db/boot'

import { StorageErrorBoundary } from './error-boundary'
import { loadFirstRunSnapshot } from './first-run-state'
import { HydrateFallback } from './hydrate-fallback'

/**
 * Route tree (07 §3.3): the pathless shell layout keeps AppShell mounted while
 * every destination is a lazy child, so table/calendar/palette/motion code can
 * never land in the initial chunk (D8). The root loader is the DB prerequisite
 * gate only — data reads stay in Dexie live queries.
 *
 * The path is the pet scope: `/pets/:petId` is the overview and the four
 * sibling segments are the scoped sections. `/pets/:petId/health` and
 * `/pets/:petId/overview` are legacy deep links that redirect (replace) to the
 * overview; any other unknown segment falls through to the 404.
 */

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    Component: AppShell,
    HydrateFallback,
    ErrorBoundary: StorageErrorBoundary,
    loader: async () => {
      await bootDatabase()
      // First paint needs the first-run facts before the shell can decide
      // between the takeover mode and the navigation frame (03 §5).
      return await loadFirstRunSnapshot()
    },
    children: [
      {
        index: true,
        lazy: () => import('@/routes/dashboard/route'),
      },
      {
        path: 'pets',
        lazy: () => import('@/routes/pets/route'),
      },
      {
        path: 'pets/:petId',
        lazy: () => import('@/routes/pets.$petId/route'),
      },
      {
        path: 'pets/:petId/appointments',
        lazy: () => import('@/routes/pets.$petId/appointments'),
      },
      {
        path: 'pets/:petId/vaccinations',
        lazy: () => import('@/routes/pets.$petId/vaccinations'),
      },
      {
        path: 'pets/:petId/records',
        lazy: () => import('@/routes/pets.$petId/records'),
      },
      {
        path: 'pets/:petId/journal',
        lazy: () => import('@/routes/pets.$petId/journal'),
      },
      {
        path: 'pets/:petId/health',
        lazy: () => import('@/routes/pets.$petId/legacy-redirect'),
      },
      {
        path: 'pets/:petId/overview',
        lazy: () => import('@/routes/pets.$petId/legacy-redirect'),
      },
      {
        path: 'appointments',
        lazy: () => import('@/routes/appointments/route'),
      },
      {
        path: 'vaccinations',
        lazy: () => import('@/routes/vaccinations/route'),
      },
      {
        path: 'records',
        lazy: () => import('@/routes/records/route'),
      },
      {
        path: 'journal',
        lazy: () => import('@/routes/journal/route'),
      },
      {
        path: 'profile',
        lazy: () => import('@/routes/profile/route'),
      },
      {
        // `/settings` intentionally falls through here: Settings lives in Profile.
        path: '*',
        lazy: () => import('@/routes/not-found'),
      },
    ],
  },
]

/** Browser router for the app; tests build a memory router from `appRoutes`. */
// BASE_URL is '/' for local runs and '/<repo>/' on GitHub Pages; the router must
// share it or every deep link 404s when the app is served from a sub-path.
export const router = createBrowserRouter(appRoutes, {
  basename: import.meta.env.BASE_URL,
})
