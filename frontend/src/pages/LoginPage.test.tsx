import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError } from '../api/client'
import { AuthContext, type AuthContextValue } from '../auth/context'
import { LoginPage } from './LoginPage'

function renderLogin(
  auth: Partial<AuthContextValue> = {},
  entry: string | { pathname: string; state?: unknown } = '/login',
) {
  const value: AuthContextValue = {
    user: null,
    status: 'anonymous',
    login: vi.fn().mockResolvedValue(undefined),
    register: vi.fn(),
    logout: vi.fn(),
    ...auth,
  }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<p>Register page</p>} />
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/events" element={<p>Events page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

const fill = async (email: string, password: string) => {
  const user = userEvent.setup()
  if (email) await user.type(screen.getByLabelText(/email/i), email)
  if (password) await user.type(screen.getByLabelText(/^password$/i), password)
  return user
}

describe('LoginPage', () => {
  it('renders the sign-in form with a link to register', () => {
    renderLogin()
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /create an account/i })).toBeInTheDocument()
  })

  it('shows required-field errors and does not call login when empty', async () => {
    const auth = renderLogin()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('rejects an invalid email address', async () => {
    const auth = renderLogin()
    const user = await fill('not-an-email', 'secret123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(screen.getByText(/valid email/i)).toBeInTheDocument()
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('logs in with the trimmed email and goes home', async () => {
    const auth = renderLogin()
    const user = await fill(' a@b.com ', 'secret123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(auth.login).toHaveBeenCalledWith('a@b.com', 'secret123')
    expect(await screen.findByText('Home page')).toBeInTheDocument()
  })

  it('returns the user to the page they were trying to open', async () => {
    renderLogin({}, { pathname: '/login', state: { from: { pathname: '/events' } } })
    const user = await fill('a@b.com', 'secret123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText('Events page')).toBeInTheDocument()
  })

  it('disables the button and shows progress while signing in', async () => {
    renderLogin({ login: vi.fn(() => new Promise<void>(() => {})) })
    const user = await fill('a@b.com', 'secret123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled()
  })

  it('shows the backend error message and re-enables the form', async () => {
    renderLogin({
      login: vi.fn().mockRejectedValue(new ApiError(401, 'Incorrect email or password')),
    })
    const user = await fill('a@b.com', 'wrongpass')
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password')
    expect(screen.getByRole('button', { name: /sign in/i })).toBeEnabled()
  })

  it('redirects an already signed-in user away from the page', () => {
    renderLogin({ status: 'authenticated', user: { email: 'a@b.com', role: 'user' } })
    expect(screen.getByText('Home page')).toBeInTheDocument()
  })

  it('links to the register page', async () => {
    renderLogin()
    await userEvent.click(screen.getByRole('link', { name: /create an account/i }))
    expect(screen.getByText('Register page')).toBeInTheDocument()
  })
})