import { request } from './client'
import type { EventInput, EventItem } from './types'

export const createEvent = (input: EventInput) =>
  request<EventItem>('/api/events', { method: 'POST', body: input })

export const updateEvent = (id: number, input: EventInput) =>
  request<EventItem>(`/api/events/${id}`, { method: 'PUT', body: input })

export const deleteEvent = (id: number) =>
  request<void>(`/api/events/${id}`, { method: 'DELETE' })

export const addSeats = (id: number, seats: number) =>
  request<EventItem>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } })