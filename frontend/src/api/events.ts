import { toSearchQuery, type EventFilters } from '../domain/filters'
import { request } from './client'
import type { EventItem } from './types'

export const fetchEvents = () => request<EventItem[]>('/api/events')

export const searchEvents = (filters: EventFilters) =>
  request<EventItem[]>('/api/events/search', { query: toSearchQuery(filters) })