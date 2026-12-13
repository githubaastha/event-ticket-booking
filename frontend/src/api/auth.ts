import { request } from './client'
import type { TokenResponse, User } from './types'

export const loginRequest = (email: string, password: string) =>
  request<TokenResponse>('/api/auth/login', { method: 'POST', body: { email, password } })

export const registerRequest = (email: string, password: string) =>
  request<unknown>('/api/auth/register', { method: 'POST', body: { email, password } })

export const fetchMe = () => request<User>('/api/auth/me')