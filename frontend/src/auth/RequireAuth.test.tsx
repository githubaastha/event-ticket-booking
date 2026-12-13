import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthContextValue } from './context'
import { RequireAuth } from './RequireAuth'

function renderAt(path: string, auth: Partial<AuthContextValue>) {
  const value: AuthContextValue = {
    user: null,
    status: 'anonymous',
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...auth,
  }
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home page</p>} />
          <Route element={<RequireAuth />}>
            <Route path="/events" element={<p>Events page</p>} />
          </Route>
          <Route element={<RequireAuth role="admin" />}>
            <Route path="/admin" element={<p>Admin page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('RequireAuth', () => {
  it('shows a loading message while the session is being checked', () => {
    renderAt('/events', { status: 'loading' })
    expect(screen.getByRole('status')).toHaveTextContent(/checking your session/i)
    expect(screen.queryByText('Events page')).not.toBeInTheDocument()
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
  })

  it('redirects signed-out visitors to the login page', () => {
    renderAt('/events', { status: 'anonymous' })
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('renders the page for a signed-in user', () => {
    renderAt('/events', {
      status: 'authenticated',
      user: { email: 'a@b.com', role: 'user' },
    })
    expect(screen.getByText('Events page')).toBeInTheDocument()
  })

  it('redirects a normal user away from an admin page', () => {
    renderAt('/admin', {
      status: 'authenticated',
      user: { email: 'a@b.com', role: 'user' },
    })
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument()
    expect(screen.getByText('Home page')).toBeInTheDocument()
  })

  it('lets an admin into an admin page', () => {
    renderAt('/admin', {
      status: 'authenticated',
      user: { email: 'boss@b.com', role: 'admin' },
    })
    expect(screen.getByText('Admin page')).toBeInTheDocument()
  })

  it('sends a signed-out visitor to login, not home, for an admin page', () => {
    renderAt('/admin', { status: 'anonymous' })
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })
})