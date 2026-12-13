import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthContextValue } from '../auth/context'
import { AppShell } from './AppShell'

function renderShell() {
  const value: AuthContextValue = {
    user: { email: 'asha@example.com', role: 'user' },
    status: 'authenticated',
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<p>Page content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('AppShell', () => {
  it('shows the navbar above the page content', () => {
    renderShell()
    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'Event Tickets' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Page content')
  })

  it('does not put the page content inside the header', () => {
    renderShell()
    expect(within(screen.getByRole('banner')).queryByText('Page content')).not.toBeInTheDocument()
  })

  it('offers a skip link that jumps to the main content', () => {
    renderShell()
    const skip = screen.getByRole('link', { name: /skip to main content/i })
    expect(skip).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })
})