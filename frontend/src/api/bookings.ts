import { request } from './client'
import type { Booking, BookResult, CancelResult } from './types'

export const bookTickets = (eventId: number, tickets: number) =>
  request<BookResult>(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } })

export const fetchMyBookings = () => request<Booking[]>('/api/bookings/me')

export const cancelBooking = (bookingId: number) =>
  request<CancelResult>(`/api/bookings/${bookingId}/cancel`, { method: 'POST' })