import { getToken } from './token'

const VALUE_ERROR_PREFIX = 'Value error, '

/** Error thrown for any failed API call. status 0 means the server was unreachable. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type QueryValue = string | number | null | undefined

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, QueryValue>
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const queryString = params.toString()
  return queryString ? `${path}?${queryString}` : path
}

/**
 * FastAPI returns {"detail": "..."} for most errors and, for 422 validation errors,
 * {"detail": [{"msg": "Value error, ..."}]}. Show the first usable message of a list,
 * without the "Value error, " prefix that Pydantic adds to custom validators.
 */
function extractMessage(payload: unknown, status: number): string {
  const detail = (payload as { detail?: unknown } | null)?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const first = detail
      .map((item) => (item as { msg?: unknown } | null)?.msg)
      .find((msg): msg is string => typeof msg === 'string' && msg.length > 0)
    if (first) {
      return first.startsWith(VALUE_ERROR_PREFIX) ? first.slice(VALUE_ERROR_PREFIX.length) : first
    }
  }
  return `Request failed (${status})`
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query } = options

  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Please check your connection and try again.')
  }

  if (response.status === 204) return undefined as T

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(response.status, extractMessage(payload, response.status))
  return payload as T
}