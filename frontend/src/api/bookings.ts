import { request } from './client'
import type { BookResult } from './types'

export const bookTickets = (eventId: number, tickets: number) =>
  request<BookResult>(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } })