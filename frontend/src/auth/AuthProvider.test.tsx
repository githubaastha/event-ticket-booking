import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fetchMe, loginRequest } from '../api/auth'
import { getToken, setToken } from '../api/token'
import { ApiError } from '../api/client'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './context'

vi.mock('../api/auth')

function Probe() {
  const { status, user, login, logout } = useAuth()
  return (
    <>
      <p>status:{status}</p>
      <p>user:{user?.email ?? 'none'}</p>
      <button onClick={() => void login('a@b.com', 'pw')}>login</button>
      <button onClick={logout}>logout</button>
    </>
  )
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
})

describe('AuthProvider', () => {
  it('is anonymous when there is no stored token', () => {
    renderProvider()
    expect(screen.getByText('status:anonymous')).toBeInTheDocument()
    expect(fetchMe).not.toHaveBeenCalled()
  })

  it('restores the session from a stored token', async () => {
    setToken('stored')
    vi.mocked(fetchMe).mockResolvedValue({ email: 'a@b.com', role: 'user' })
    renderProvider()
    expect(screen.getByText('status:loading')).toBeInTheDocument()
    expect(await screen.findByText('status:authenticated')).toBeInTheDocument()
    expect(screen.getByText('user:a@b.com')).toBeInTheDocument()
  })

  it('clears an invalid stored token and becomes anonymous', async () => {
    setToken('expired')
    vi.mocked(fetchMe).mockRejectedValue(new ApiError(401, 'Could not validate credentials'))
    renderProvider()
    expect(await screen.findByText('status:anonymous')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('stores the token and loads the user on login', async () => {
    vi.mocked(loginRequest).mockResolvedValue({ access_token: 'tok', token_type: 'bearer' })
    vi.mocked(fetchMe).mockResolvedValue({ email: 'a@b.com', role: 'user' })
    renderProvider()
    await userEvent.click(screen.getByText('login'))
    expect(await screen.findByText('user:a@b.com')).toBeInTheDocument()
    expect(getToken()).toBe('tok')
  })

  it('clears the token and user on logout', async () => {
    setToken('stored')
    vi.mocked(fetchMe).mockResolvedValue({ email: 'a@b.com', role: 'user' })
    renderProvider()
    await screen.findByText('status:authenticated')
    await userEvent.click(screen.getByText('logout'))
    expect(screen.getByText('status:anonymous')).toBeInTheDocument()
    expect(screen.getByText('user:none')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })
})