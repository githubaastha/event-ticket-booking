import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth/AuthProvider'

beforeEach(() => localStorage.clear())

describe('App', () => {
  it('sends signed-out visitors to the sign-in page', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument()
  })
})