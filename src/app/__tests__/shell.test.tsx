import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import { appRoutes } from '@/app/router'
import { saveOwner } from '@/lib/db/repositories/owners'
import { createPet } from '@/lib/db/repositories/pets'
import type { Pet } from '@/lib/rules/types'
import { resetDatabaseForTests } from '@/test/db-utils'

function renderApp(initialPath = '/') {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialPath] })
  render(<RouterProvider router={router} />)
  return router
}

async function waitForShell(): Promise<void> {
  await screen.findByTestId('page-title')
}

interface Seeded {
  bella: Pet
  miso: Pet
}

async function seedPets(): Promise<Seeded> {
  await saveOwner({ name: 'Test Owner', email: '', phone: '', address: '' })
  const bella = await createPet({
    name: 'Bella',
    species: 'Dog',
    breed: 'Golden Retriever mix',
    sex: 'female',
    dateOfBirth: '2022-01-01',
    weightKg: 12.4,
    microchip: null,
  })
  const miso = await createPet({
    name: 'Miso',
    species: 'Cat',
    breed: null,
    sex: 'male',
    dateOfBirth: '2023-02-01',
    weightKg: 4.2,
    microchip: null,
  })
  return { bella, miso }
}

describe('AppShell — pets sidebar + contextual top nav (07 §3)', () => {
  let seeded: Seeded

  beforeEach(async () => {
    window.innerWidth = 1440
    window.localStorage.clear()
    await resetDatabaseForTests()
    seeded = await seedPets()
  })

  it('renders the sr-only Home h1 in the content and all five sections in the band', async () => {
    renderApp('/')
    await waitForShell()

    // nav 02: no visible title, so every section stays in the row and the
    // current one carries the mark. Plan 09: the route owns the h1 now, so the
    // band is heading-free and Home keeps `page-title` as a sr-only h1.
    const title = screen.getByTestId('page-title')
    expect(title).toHaveTextContent('Home')
    expect(title.tagName).toBe('H1')
    expect(title.className).toContain('sr-only')
    expect(screen.getByTestId('app-header').contains(title)).toBe(false)
    expect(screen.getByTestId('app-scroll').contains(title)).toBe(true)
    expect(title).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    for (const key of ['home', 'appointments', 'vaccinations', 'records', 'journal']) {
      expect(screen.getByTestId(`topnav-${key}`)).toBeInTheDocument()
    }
    expect(screen.queryByTestId('nav-dashboard')).not.toBeInTheDocument()
    expect(screen.queryByTestId('nav-pets')).not.toBeInTheDocument()
    expect(screen.queryByTestId('nav-profile')).not.toBeInTheDocument()
    expect(screen.queryByTestId('footer-owner-name')).not.toBeInTheDocument()

    expect(await screen.findByTestId('header-profile')).toHaveAttribute('href', '/profile')
    expect(screen.getByTestId('sidebar-brand')).toHaveAttribute('aria-label', 'PetLog — Home')
    expect(screen.getByTestId('header-theme-toggle')).toHaveAccessibleName('Switch to dark theme')
    expect(screen.getByTestId('sidebar-all-pets')).toHaveAttribute('href', '/pets')
    expect(screen.getByTestId('sidebar-add-pet')).toBeInTheDocument()

    expect(await screen.findByTestId(`sidebar-pet-${seeded.bella.id}`)).toHaveTextContent('Bella')
    expect(screen.getByTestId(`sidebar-pet-${seeded.miso.id}`)).toHaveTextContent('Miso')
    expect(screen.queryByTestId('sidebar-pets-empty')).not.toBeInTheDocument()
  })

  it('keeps the band heading-free while the route owns the single h1 inside <main>', async () => {
    renderApp('/')
    await waitForShell()

    const header = screen.getByTestId('app-header')
    const title = screen.getByTestId('page-title')
    expect(header.contains(title)).toBe(false)
    expect(screen.getByTestId('app-scroll').contains(title)).toBe(true)
    expect(title.tagName).toBe('H1')
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    // nav 02: the h1 is sr-only on Home and the current marker is the nav link.
    expect(title.className).toContain('sr-only')
    expect(title).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    // A real banner landmark: the header is no longer nested in the scroller.
    expect(header.closest('main')).toBeNull()

    // The band owns the one sidebar toggle; the brand row does not.
    const toggle = screen.getByTestId('sidebar-toggle')
    expect(header.contains(toggle)).toBe(true)
    expect(screen.getByTestId('app-sidebar').contains(toggle)).toBe(false)
    expect(toggle).toHaveAttribute('aria-label', 'Toggle sidebar')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    // The skip link is the first focusable control and reaches the content.
    const skip = screen.getByTestId('skip-link')
    expect(skip).toHaveAttribute('href', '#main-content')
    expect(screen.getByTestId('app-scroll')).toHaveAttribute('id', 'main-content')
    expect(screen.getByTestId('app-scroll').tagName).toBe('MAIN')
  })

  it('updates document.title from the band', async () => {
    renderApp('/')
    await waitForShell()

    expect(screen.getByTestId('page-section')).toHaveTextContent('Household')
    await waitFor(() => expect(document.title).toBe('Home · PetLog'))
  })

  it('keeps the pet scope across sections: Overview is the first slot, the breadcrumb leaves', async () => {
    const router = renderApp(`/pets/${seeded.bella.id}`)
    await waitForShell()
    // The band paints before the pet read lands; the title follows the live row.
    await waitFor(() => expect(screen.getByTestId('page-title')).toHaveTextContent('Bella'))
    // Option C (plan §1d): the first slot is the scope's home — Overview inside
    // a pet, current on the pet's own home. No caret, no "Back to …" name.
    expect(screen.getByTestId('page-title')).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('topnav-home')).toHaveTextContent('Overview')
    expect(screen.getByTestId('topnav-home')).toHaveAttribute('href', `/pets/${seeded.bella.id}`)
    expect(screen.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByTestId('topnav-home')).not.toHaveAttribute('aria-label')
    expect(screen.getByTestId('topnav-home')).not.toHaveAttribute('title')
    expect(screen.getByTestId('topnav-home').querySelector('svg')).toBeNull()
    // The overline is the breadcrumb: Household (a link home) › Bella.
    await waitFor(() => expect(screen.getByTestId('page-section')).toHaveTextContent('Household'))
    expect(screen.getByTestId('page-section')).toHaveTextContent('Bella')
    expect(screen.getByTestId('page-section').querySelector('a')).toHaveAttribute(
      'aria-label',
      'Household home',
    )

    fireEvent.click(screen.getByTestId('topnav-journal'))
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pets/${seeded.bella.id}/journal`),
    )
    // All five sections stay; the section carries the marker and Overview is at
    // rest. Plan 09 moved the h1 to the route, so a section page is titled by
    // its section; the breadcrumb still carries the pet without repeating it.
    expect(screen.getByTestId('page-title')).toHaveTextContent('Journal')
    expect(screen.getByTestId('page-title')).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('topnav-journal')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByTestId('topnav-journal')).toHaveAttribute('data-active', 'true')
    expect(screen.getByTestId('page-section')).toHaveTextContent('Household')
    expect(screen.getByTestId('page-section')).toHaveTextContent('Bella')
    expect(screen.getByTestId('pet-section-journal')).toBeInTheDocument()
    expect(screen.getByTestId('topnav-home')).toHaveTextContent('Overview')
    expect(screen.getByTestId('topnav-home')).toHaveAttribute('href', `/pets/${seeded.bella.id}`)
    expect(screen.getByTestId('topnav-home')).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('topnav-home')).not.toHaveAttribute('aria-label')

    // The brand mark is the way home.
    fireEvent.click(screen.getByTestId('sidebar-brand'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(screen.getByTestId('page-title')).toHaveTextContent('Home')
    expect(screen.getByTestId('topnav-home')).toHaveTextContent('Home')
    expect(screen.getByTestId('topnav-home')).toHaveAttribute('href', '/')
    expect(screen.getByTestId('topnav-home')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByTestId('topnav-home')).not.toHaveAttribute('aria-label')
    expect(screen.getByTestId('topnav-home')).not.toHaveAttribute('title')
    expect(screen.getByTestId('topnav-home').querySelector('svg')).toBeNull()
    await waitFor(() => expect(document.title).toBe('Home · PetLog'))
  })

  it('opens household sections when no pet is selected; the section marks the nav', async () => {
    const router = renderApp('/')
    await waitForShell()

    fireEvent.click(screen.getByTestId('topnav-vaccinations'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/vaccinations'))
    await waitFor(() => expect(screen.getByTestId('page-title')).toHaveTextContent('Vaccinations'))
    expect(screen.getByTestId('topnav-vaccinations')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByTestId('page-title')).not.toHaveAttribute('aria-current')
    expect(screen.getByTestId('page-section')).toHaveTextContent('Household')
  })

  it('returns the active pet to its overview but keeps the section for another pet (decision 2)', async () => {
    const router = renderApp(`/pets/${seeded.bella.id}/vaccinations`)
    await waitForShell()
    await screen.findByTestId(`sidebar-pet-${seeded.miso.id}`)

    fireEvent.click(screen.getByTestId(`sidebar-pet-${seeded.miso.id}`))
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/pets/${seeded.miso.id}/vaccinations`),
    )

    fireEvent.click(screen.getByTestId(`sidebar-pet-${seeded.miso.id}`))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/pets/${seeded.miso.id}`))
    // The pet home owns the heading now: it starts as the loading title and
    // settles on the live pet name.
    await waitFor(() => expect(screen.getByTestId('page-title')).toHaveTextContent('Miso'))
  })

  it('marks the active pet in the sidebar and exposes it to assistive tech', async () => {
    const router = renderApp(`/pets/${seeded.bella.id}/records`)
    await waitForShell()

    const active = await screen.findByTestId(`sidebar-pet-${seeded.bella.id}`)
    await waitFor(() => expect(active).toHaveAttribute('data-active', 'true'))
    expect(active).toHaveAttribute('aria-current', 'page')
    expect(screen.getByTestId(`sidebar-pet-${seeded.miso.id}`)).toHaveAttribute(
      'data-active',
      'false',
    )
    expect(router.state.location.pathname).toBe(`/pets/${seeded.bella.id}/records`)
  })

  it('adds a pet from the sidebar and selects the new pet (decision 3)', async () => {
    const router = renderApp('/')
    await waitForShell()

    fireEvent.click(screen.getByTestId('sidebar-add-pet'))
    const form = await screen.findByTestId('pet-form')
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Coco' } })
    fireEvent.change(screen.getByLabelText('Species'), { target: { value: 'Dog' } })
    fireEvent.change(screen.getByLabelText('Date of birth'), { target: { value: '2022-05-01' } })
    fireEvent.change(screen.getByLabelText('Weight (kg)'), { target: { value: '8.1' } })
    fireEvent.click(screen.getByTestId('pet-form-submit'))

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/pets\/[^/]+$/u))
    await waitFor(() => expect(screen.getByTestId('page-title')).toHaveTextContent('Coco'))
    expect(form).not.toBeInTheDocument()
  })

  it('selects a pet created from /pets?new=1 (All-pets + palette path)', async () => {
    const router = renderApp('/pets?new=1')
    await waitForShell()

    await screen.findByTestId('pet-form')
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Coco' } })
    fireEvent.change(screen.getByLabelText('Species'), { target: { value: 'Dog' } })
    fireEvent.change(screen.getByLabelText('Date of birth'), { target: { value: '2022-05-01' } })
    fireEvent.change(screen.getByLabelText('Weight (kg)'), { target: { value: '8.1' } })
    fireEvent.click(screen.getByTestId('pet-form-submit'))

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/pets\/[^/]+$/u))
    await waitFor(() => expect(screen.getByTestId('page-title')).toHaveTextContent('Coco'))
  })

  it('offers the empty state and the same add action when there are no pets', async () => {
    await resetDatabaseForTests()
    await saveOwner({ name: 'Test Owner', email: '', phone: '', address: '' })
    renderApp('/')
    await waitForShell()

    expect(await screen.findByTestId('sidebar-pets-empty')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('sidebar-add-pet'))
    expect(await screen.findByTestId('pet-form')).toBeInTheDocument()
  })

  it('shows the filter only past 8 pets', async () => {
    for (let index = 0; index < 7; index += 1) {
      await createPet({
        name: `Pet ${index}`,
        species: 'Cat',
        breed: null,
        sex: 'unknown',
        dateOfBirth: '2023-01-01',
        weightKg: 4,
        microchip: null,
      })
    }
    renderApp('/')
    await waitForShell()

    const filter = await screen.findByTestId('sidebar-pet-filter')
    fireEvent.change(filter, { target: { value: 'bella' } })
    await waitFor(() => expect(screen.getByTestId(`sidebar-pet-${seeded.bella.id}`)).toBeVisible())
    expect(screen.queryByTestId(`sidebar-pet-${seeded.miso.id}`)).not.toBeInTheDocument()
  })

  it('stays expanded down to 1024 and forces the rail below it', async () => {
    renderApp('/')
    await waitForShell()
    const sidebar = screen.getByTestId('app-sidebar')
    expect(sidebar).toHaveAttribute('data-state', 'expanded')

    act(() => {
      window.innerWidth = 1024
      window.dispatchEvent(new Event('resize'))
    })
    await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'expanded'))
    expect(await screen.findByTestId('header-profile')).toBeInTheDocument()

    act(() => {
      window.innerWidth = 900
      window.dispatchEvent(new Event('resize'))
    })
    await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'collapsed'))
    // Below 1024 the rail is forced, so the toggle must not be offered anywhere.
    expect(screen.queryByTestId('sidebar-toggle')).not.toBeInTheDocument()
    // The top nav stays usable and the pets become 40 px avatar tiles.
    expect(screen.getByTestId('topnav-journal')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByTestId(`sidebar-pet-${seeded.bella.id}`)).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Bella'),
      ),
    )

    act(() => {
      window.innerWidth = 1440
      window.dispatchEvent(new Event('resize'))
    })
    await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'expanded'))
  })

  it('toggles the rail from the band, the only place the control exists', async () => {
    renderApp('/')
    await waitForShell()
    const sidebar = screen.getByTestId('app-sidebar')
    const toggle = screen.getByTestId('sidebar-toggle')
    expect(screen.getByTestId('app-header').contains(toggle)).toBe(true)
    expect(sidebar.contains(toggle)).toBe(false)

    fireEvent.click(toggle)
    await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'collapsed'))
    expect(screen.getByTestId('sidebar-toggle')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByTestId('sidebar-toggle'))
    await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'expanded'))
  })

  it('keeps /settings a 404 inside the shell', async () => {
    renderApp('/settings')
    await waitForShell()

    expect(await screen.findByTestId('not-found')).toBeInTheDocument()
    expect(screen.getByTestId('page-title')).toHaveTextContent('Page not found')
    expect(screen.getByTestId('app-sidebar')).toBeInTheDocument()
    expect(screen.getByTestId('topnav-home')).toBeInTheDocument()
  })

  it('opens the command palette from the top nav search', async () => {
    renderApp('/')
    await waitForShell()

    fireEvent.click(screen.getByTestId('header-search'))
    // The palette is a lazy chunk: a cold CI runner needs longer than the 1 s
    // default before its first paint, and this assertion has flaked twice there.
    expect(
      await screen.findByTestId('command-palette', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('flips the theme from the top nav in one click per direction (t12)', async () => {
    renderApp('/')
    await waitForShell()

    const toggle = screen.getByTestId('header-theme-toggle')
    expect(toggle).toHaveAccessibleName('Switch to dark theme')
    expect(toggle).toHaveAttribute(
      'aria-description',
      'Switch to dark theme. Your choice is remembered in this browser.',
    )
    expect(toggle).not.toHaveAttribute('aria-pressed')

    fireEvent.click(toggle)
    await waitFor(() => expect(toggle).toHaveAccessibleName('Switch to light theme'))
    expect(window.localStorage.getItem('pet-health.theme.v1')).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    fireEvent.click(toggle)
    await waitFor(() => expect(toggle).toHaveAccessibleName('Switch to dark theme'))
    expect(window.localStorage.getItem('pet-health.theme.v1')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
