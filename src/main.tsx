import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'

import { router } from '@/app/router'
import { initTheme } from '@/lib/theme'

import './index.css'

// The inline script in index.html has already applied the stored/system theme
// before the first frame; initTheme keeps the module in sync and starts the
// cross-tab + OS listeners. No visible change, no flash (07 §4.5).
initTheme()

// The only eager route surface: RouterProvider + the shell. Every destination
// is a lazy chunk (D2/D8).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
