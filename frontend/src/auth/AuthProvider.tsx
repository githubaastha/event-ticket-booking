import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchMe, loginRequest, registerRequest } from '../api/auth'
import { clearToken, getToken, setToken } from '../api/token'
import type { User } from '../api/types'
import { AuthContext, type AuthContextValue, type AuthStatus } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // With a stored token we must ask the backend who it belongs to before deciding.
  const [status, setStatus] = useState<AuthStatus>(getToken() ? 'loading' : 'anonymous')

  useEffect(() => {
    if (!getToken()) return
    let cancelled = false
    fetchMe()
      .then((me) => {
        if (cancelled) return
        setUser(me)
        setStatus('authenticated')
      })
      .catch(() => {
        clearToken() // expired or invalid token
        if (cancelled) return
        setUser(null)
        setStatus('anonymous')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const { access_token } = await loginRequest(email, password)
    setToken(access_token)
    try {
      setUser(await fetchMe())
      setStatus('authenticated')
    } catch (error) {
      clearToken()
      throw error
    }
  }, [])

  const register = useCallback(
    async (email: string, password: string) => {
      await registerRequest(email, password)
      await login(email, password) // the API returns no token on register, so sign in right away
    },
    [login],
  )

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
    setStatus('anonymous')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, register, logout }),
    [user, status, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}