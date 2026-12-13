import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError } from '../api/client'
import { AuthContext, type AuthContextValue } from '../auth/context'
import { RegisterPage } from './RegisterPage'

function renderRegister(auth: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    user: null,
    status: 'anonymous',
    login: vi.fn(),
    register: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
    ...auth,
  }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

const fill = async (email: string, password: string, confirm: string) => {
  const user = userEvent.setup()
  if (email) await user.type(screen.getByLabelText(/email/i), email)
  if (password) await user.type(screen.getByLabelText(/^password$/i), password)
  if (confirm) await user.type(screen.getByLabelText(/confirm password/i), confirm)
  return user
}

describe('RegisterPage', () => {
  it('renders the registration form with a link to sign in', () => {
    renderRegister()
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows required-field errors and does not register when empty', async () => {
    const auth = renderRegister()
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    expect(screen.getByText(/confirm your password/i)).toBeInTheDocument()
    expect(auth.register).not.toHaveBeenCalled()
  })

  it('rejects passwords that do not match', async () => {
    const auth = renderRegister()
    const user = await fill('a@b.com', 'secret123', 'different')
    await user.click(screen.getByRole('button', { name: /create account/i }))
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    expect(auth.register).not.toHaveBeenCalled()
  })

  it('registers with the trimmed email and goes home', async () => {
    const auth = renderRegister()
    const user = await fill(' a@b.com ', 'secret123', 'secret123')
    await user.click(screen.getByRole('button', { name: /create account/i }))
    expect(auth.register).toHaveBeenCalledWith('a@b.com', 'secret123')
    expect(await screen.findByText('Home page')).toBeInTheDocument()
  })

  it('disables the button and shows progress while creating the account', async () => {
    renderRegister({ register: vi.fn(() => new Promise<void>(() => {})) })
    const user = await fill('a@b.com', 'secret123', 'secret123')
    await user.click(screen.getByRole('button', { name: /create account/i }))
    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled()
  })

  it('shows the backend error message and re-enables the form', async () => {
    renderRegister({
      register: vi.fn().mockRejectedValue(new ApiError(400, 'Email already registered')),
    })
    const user = await fill('a@b.com', 'secret123', 'secret123')
    await user.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered')
    expect(screen.getByRole('button', { name: /create account/i })).toBeEnabled()
  })

  it('redirects an already signed-in user away from the page', () => {
    renderRegister({ status: 'authenticated', user: { email: 'a@b.com', role: 'user' } })
    expect(screen.getByText('Home page')).toBeInTheDocument()
  })

  it('links to the sign-in page', async () => {
    renderRegister()
    await userEvent.click(screen.getByRole('link', { name: /sign in/i }))
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })
})