export type Role = 'user' | 'admin'

export interface User {
  email: string
  role: Role
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface EventItem {
  id: number
  code: string
  name: string
  venue: string
  category: string
  starts_at: string // ISO 8601 date-time
  ticket_price: string // decimal sent as a string, e.g. "1500.00"
  seats_available: number
}

// Body for creating or updating an event (admin).
export type EventInput = Omit<EventItem, 'id'>

export type BookingStatus = 'confirmed' | 'cancelled'

// One row of GET /api/bookings/me (flat, no nested event).
export interface Booking {
  id: number
  event_id: number
  event_name: string
  event_starts_at: string // ISO 8601 date-time
  tickets: number
  total_price: string // decimal sent as a string
  booked_at: string // ISO 8601 date-time
  status: BookingStatus
}

// Response of POST /api/events/{id}/book.
export interface BookResult {
  event_id: number
  tickets: number
}

// Response of POST /api/bookings/{id}/cancel.
export interface CancelResult {
  id: number
  status: BookingStatus
}