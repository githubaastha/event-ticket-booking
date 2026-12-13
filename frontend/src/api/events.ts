import { request } from './client'
import type { EventItem } from './types'

export const fetchEvents = () => request<EventItem[]>('/api/events')