import { ApiError, request } from './client'
import { clearToken, setToken } from './token'

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  clearToken()
})

describe('request', () => {
  it('returns the parsed JSON body on success', async () => {
    stubFetch(jsonResponse(200, [{ id: 1 }]))
    await expect(request('/api/events')).resolves.toEqual([{ id: 1 }])
  })

  it('returns undefined for a 204 response', async () => {
    stubFetch(jsonResponse(204))
    await expect(request('/api/events/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('sends the stored token as a Bearer header', async () => {
    setToken('abc123')
    const fetchMock = stubFetch(jsonResponse(200, {}))
    await request('/api/auth/me')
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers.Authorization).toBe('Bearer abc123')
  })

  it('sends no Authorization header when there is no token', async () => {
    const fetchMock = stubFetch(jsonResponse(200, {}))
    await request('/api/events')
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers.Authorization).toBeUndefined()
  })

  it('sends a JSON body with the right content type', async () => {
    const fetchMock = stubFetch(jsonResponse(200, {}))
    await request('/api/events/1/book', { method: 'POST', body: { tickets: 2 } })
    const [, init] = fetchMock.mock.calls[0]
    expect(init.method).toBe('POST')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.body).toBe(JSON.stringify({ tickets: 2 }))
  })

  it('builds a query string and skips empty values', async () => {
    const fetchMock = stubFetch(jsonResponse(200, []))
    await request('/api/events/search', {
      query: { name: 'rock', venue: '', category: undefined, max_price: 500 },
    })
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=rock&max_price=500')
  })

  it('throws an ApiError carrying the backend detail message', async () => {
    stubFetch(jsonResponse(400, { detail: 'Not enough seats available' }))
    await expect(request('/api/events/1/book', { method: 'POST', body: { tickets: 99 } }))
      .rejects.toMatchObject({ name: 'ApiError', status: 400, message: 'Not enough seats available' })
  })

  it('shows the first message when detail is a list (422)', async () => {
    stubFetch(
      jsonResponse(422, {
        detail: [{ msg: 'field required' }, { msg: 'value is not a valid email address' }],
      }),
    )
    await expect(request('/api/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 422,
      message: 'field required',
    })
  })

  it('removes the "Value error, " prefix from a validation message', async () => {
    stubFetch(
      jsonResponse(422, {
        detail: [
          {
            loc: ['body', 'password'],
            msg: 'Value error, Password must contain a symbol',
            type: 'value_error',
          },
        ],
      }),
    )
    await expect(request('/api/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 422,
      message: 'Password must contain a symbol',
    })
  })

  it('skips list items that have no usable msg', async () => {
    stubFetch(jsonResponse(422, { detail: [{ type: 'missing' }, { msg: 'Field required' }] }))
    await expect(request('/api/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      message: 'Field required',
    })
  })

  it('falls back to a generic message when the detail list has no usable msg', async () => {
    stubFetch(jsonResponse(422, { detail: [] }))
    await expect(request('/api/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 422,
      message: 'Request failed (422)',
    })
  })

  it('keeps showing a plain string detail unchanged', async () => {
    stubFetch(jsonResponse(400, { detail: 'Value error, this one is a plain string' }))
    await expect(request('/api/events/1/book', { method: 'POST', body: { tickets: 1 } })).rejects.toMatchObject({
      status: 400,
      message: 'Value error, this one is a plain string',
    })
  })

  it('falls back to a generic message when the error body is not JSON', async () => {
    stubFetch(new Response('Internal Server Error', { status: 500 }))
    await expect(request('/api/events')).rejects.toMatchObject({
      status: 500,
      message: 'Request failed (500)',
    })
  })

  it('throws an ApiError with status 0 when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const promise = request('/api/events')
    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toMatchObject({ status: 0 })
  })
})