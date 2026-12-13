import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/context'
import { RequireAuth } from './auth/RequireAuth'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'

function Page({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="space-y-3 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-indigo-400">{title}</h1>
      {children}
    </section>
  )
}

export default function App() {
  const { user, logout } = useAuth()

  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 text-slate-100">
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<RequireAuth />}>
          <Route
            path="/"
            element={
              <Page title="Event Tickets">
                <p>
                  Signed in as {user?.email} ({user?.role})
                </p>
                <button
                  onClick={logout}
                  className="rounded-lg bg-indigo-500 px-4 py-2 font-medium hover:bg-indigo-400"
                >
                  Sign out
                </button>
              </Page>
            }
          />
        </Route>
        <Route element={<RequireAuth role="admin" />}>
          <Route path="/admin" element={<Page title="Admin" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}