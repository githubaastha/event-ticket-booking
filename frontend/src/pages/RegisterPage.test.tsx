import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError } from '../api/client'
import { AuthContext, type AuthContextValue } from '../auth/context'
import { PASSWORD_RULES, type PasswordRuleId } from '../auth/passwordRules'
import { RegisterPage } from './RegisterPage'

const STRONG = 'StrongPass123!'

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

const ruleLabel = (id: PasswordRuleId) => PASSWORD_RULES.find((rule) => rule.id === id)!.label
const ruleItem = (id: PasswordRuleId) => screen.getByText(ruleLabel(id)).closest('li')!
const submitButton = () => screen.getByRole('button', { name: /create account/i })

describe('RegisterPage', () => {
  it('renders the registration form with a link to sign in', () => {
    renderRegister()
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows email and confirmation errors on submit when they are empty', async () => {
    const auth = renderRegister()
    const user = await fill('', STRONG, '')
    await user.click(submitButton())
    expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    expect(screen.getByText(/confirm your password/i)).toBeInTheDocument()
    expect(auth.register).not.toHaveBeenCalled()
  })

  it('rejects passwords that do not match', async () => {
    const auth = renderRegister()
    const user = await fill('a@b.com', STRONG, 'different')
    await user.click(submitButton())
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    expect(auth.register).not.toHaveBeenCalled()
  })

  it('registers with the trimmed email and goes home', async () => {
    const auth = renderRegister()
    const user = await fill(' a@b.com ', STRONG, STRONG)
    await user.click(submitButton())
    expect(auth.register).toHaveBeenCalledWith('a@b.com', STRONG)
    expect(await screen.findByText('Home page')).toBeInTheDocument()
  })

  it('disables the button and shows progress while creating the account', async () => {
    renderRegister({ register: vi.fn(() => new Promise<void>(() => {})) })
    const user = await fill('a@b.com', STRONG, STRONG)
    await user.click(submitButton())
    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled()
  })

  it('shows the backend error message and re-enables the form', async () => {
    renderRegister({
      register: vi.fn().mockRejectedValue(new ApiError(400, 'Email already registered')),
    })
    const user = await fill('a@b.com', STRONG, STRONG)
    await user.click(submitButton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered')
    expect(submitButton()).toBeEnabled()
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

describe('RegisterPage password checklist', () => {
  it('lists every password rule before the user types', () => {
    renderRegister()
    for (const rule of PASSWORD_RULES) {
      expect(screen.getByText(rule.label)).toBeInTheDocument()
    }
    expect(ruleItem('length')).toHaveAttribute('data-met', 'false')
    expect(ruleItem('symbol')).toHaveAttribute('data-met', 'false')
  })

  it('updates each rule as the user types', async () => {
    renderRegister()
    const user = userEvent.setup()
    const field = screen.getByLabelText(/^password$/i)

    await user.type(field, 'a')
    expect(ruleItem('lowercase')).toHaveAttribute('data-met', 'true')
    expect(ruleItem('uppercase')).toHaveAttribute('data-met', 'false')

    await user.type(field, 'B')
    expect(ruleItem('uppercase')).toHaveAttribute('data-met', 'true')

    await user.type(field, '7')
    expect(ruleItem('number')).toHaveAttribute('data-met', 'true')
    expect(ruleItem('length')).toHaveAttribute('data-met', 'false')

    await user.type(field, '!cdef')
    expect(ruleItem('symbol')).toHaveAttribute('data-met', 'true')
    expect(ruleItem('length')).toHaveAttribute('data-met', 'true')
  })

  it('marks the byte limit as unmet when the password is too long', async () => {
    renderRegister()
    await fill('', 'Aa1!' + 'a'.repeat(69), '') // 73 bytes
    expect(ruleItem('maxBytes')).toHaveAttribute('data-met', 'false')
  })

  it('keeps the submit button disabled until every rule passes', async () => {
    renderRegister()
    const user = userEvent.setup()
    const field = screen.getByLabelText(/^password$/i)

    expect(submitButton()).toBeDisabled()
    await user.type(field, 'weakpass')
    expect(submitButton()).toBeDisabled()
    await user.clear(field)
    await user.type(field, STRONG)
    expect(submitButton()).toBeEnabled()
  })

  it('keeps the submit button disabled when the password is over 72 bytes', async () => {
    renderRegister()
    await fill('', 'Aa1!' + 'a'.repeat(69), '')
    expect(submitButton()).toBeDisabled()
  })

  it('does not register a weak password even when the form is submitted with Enter', async () => {
    const auth = renderRegister()
    const user = await fill('a@b.com', 'weakpass', 'weakpass')
    await user.keyboard('{Enter}')
    expect(auth.register).not.toHaveBeenCalled()
  })
})