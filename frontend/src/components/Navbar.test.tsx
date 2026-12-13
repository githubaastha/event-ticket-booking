import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { User } from '../api/types'
import { AuthContext, type AuthContextValue } from '../auth/context'
import { Navbar } from './Navbar'

const USER: User = { email: 'asha@example.com', role: 'user' }
const ADMIN: User = { email: 'boss@example.com', role: 'admin' }

interface RenderOptions {
  user?: User | null
  status?: AuthContextValue['status']
  path?: string
  logout?: () => void
}

function renderNavbar({ user = null, status, path = '/', logout = vi.fn() }: RenderOptions = {}) {
  const value: AuthContextValue = {
    user,
    status: status ?? (user ? 'authenticated' : 'anonymous'),
    login: vi.fn(),
    register: vi.fn(),
    logout,
  }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <Navbar />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

const link = (name: string) => screen.queryByRole('link', { name })
const menuToggle = () => screen.getByRole('button', { name: /(open|close) menu/i })
const mainNav = () => screen.getByRole('navigation', { name: /main/i })

describe('Navbar links', () => {
  it('always shows the brand, linking to the home page', () => {
    renderNavbar()
    expect(screen.getByRole('link', { name: 'Event Tickets' })).toHaveAttribute('href', '/')
  })

  it('shows Sign in and Create account to signed-out visitors only', () => {
    renderNavbar()
    expect(link('Sign in')).toHaveAttribute('href', '/login')
    expect(link('Create account')).toHaveAttribute('href', '/register')
    expect(link('Events')).not.toBeInTheDocument()
    expect(link('My Bookings')).not.toBeInTheDocument()
    expect(link('Admin')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument()
  })

  it('shows neither set of links while the session is being checked', () => {
    renderNavbar({ status: 'loading' })
    expect(link('Event Tickets')).toBeInTheDocument()
    expect(link('Sign in')).not.toBeInTheDocument()
    expect(link('Events')).not.toBeInTheDocument()
  })

  it('shows Events, My Bookings, the email and Sign out to a normal user', () => {
    renderNavbar({ user: USER })
    expect(link('Events')).toHaveAttribute('href', '/')
    expect(link('My Bookings')).toHaveAttribute('href', '/bookings')
    expect(screen.getByText('asha@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument()
    expect(link('Sign in')).not.toBeInTheDocument()
    expect(link('Create account')).not.toBeInTheDocument()
  })

  it('hides the Admin link from a normal user', () => {
    renderNavbar({ user: USER })
    expect(link('Admin')).not.toBeInTheDocument()
  })

  it('shows the Admin link to an admin, along with the normal links', () => {
    renderNavbar({ user: ADMIN })
    expect(link('Admin')).toHaveAttribute('href', '/admin')
    expect(link('Events')).toBeInTheDocument()
    expect(link('My Bookings')).toBeInTheDocument()
  })

  it('calls logout when Sign out is clicked', async () => {
    const logout = vi.fn()
    renderNavbar({ user: USER, logout })
    await userEvent.click(screen.getByRole('button', { name: /sign out/i }))
    expect(logout).toHaveBeenCalledTimes(1)
  })
})

describe('Navbar active link', () => {
  it('marks Events as current on the home page only', () => {
    renderNavbar({ user: USER, path: '/' })
    expect(link('Events')).toHaveAttribute('aria-current', 'page')
    expect(link('My Bookings')).not.toHaveAttribute('aria-current')
  })

  it('marks My Bookings, not Events, as current on /bookings', () => {
    renderNavbar({ user: USER, path: '/bookings' })
    expect(link('My Bookings')).toHaveAttribute('aria-current', 'page')
    expect(link('Events')).not.toHaveAttribute('aria-current')
  })
})

describe('Navbar mobile menu', () => {
  it('starts closed, with a toggle wired to the navigation', () => {
    renderNavbar({ user: USER })
    expect(menuToggle()).toHaveAccessibleName(/open menu/i)
    expect(menuToggle()).toHaveAttribute('aria-expanded', 'false')
    expect(mainNav().id).not.toBe('')
    expect(menuToggle()).toHaveAttribute('aria-controls', mainNav().id)
    expect(mainNav()).toHaveAttribute('data-open', 'false')
  })

  it('opens and closes with the toggle button', async () => {
    renderNavbar({ user: USER })
    const user = userEvent.setup()

    await user.click(menuToggle())
    expect(menuToggle()).toHaveAccessibleName(/close menu/i)
    expect(menuToggle()).toHaveAttribute('aria-expanded', 'true')
    expect(mainNav()).toHaveAttribute('data-open', 'true')

    await user.click(menuToggle())
    expect(menuToggle()).toHaveAttribute('aria-expanded', 'false')
    expect(mainNav()).toHaveAttribute('data-open', 'false')
  })

  it('closes after the user picks a link', async () => {
    renderNavbar({ user: USER })
    const user = userEvent.setup()
    await user.click(menuToggle())
    await user.click(screen.getByRole('link', { name: 'My Bookings' }))
    expect(menuToggle()).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes when Escape is pressed', async () => {
    renderNavbar({ user: USER })
    const user = userEvent.setup()
    await user.click(menuToggle())
    await user.keyboard('{Escape}')
    expect(menuToggle()).toHaveAttribute('aria-expanded', 'false')
  })

  it('is available to signed-out visitors too', () => {
    renderNavbar()
    expect(menuToggle()).toHaveAttribute('aria-expanded', 'false')
  })
})