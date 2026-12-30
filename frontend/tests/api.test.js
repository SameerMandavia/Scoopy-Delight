import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, setSession } from '../src/shared/utils/api'

const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status })

afterEach(() => { setSession(null); vi.unstubAllGlobals() })

describe('api client', () => {
  it('returns the JSON body, or null when a successful reply has none', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(reply(200, { ok: 1 })).mockResolvedValueOnce(reply(201)).mockResolvedValueOnce(reply(204)))
    await expect(api('/x')).resolves.toEqual({ ok: 1 })
    await expect(api('/x')).resolves.toBeNull()
    await expect(api('/x')).resolves.toBeNull()
  })

  it('turns Problem Details into an error with field messages', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(400, { detail: 'Check the fields.', errors: { pin: 'Bad PIN' } })))
    await expect(api('/x')).rejects.toMatchObject({ status: 400, message: 'Check the fields.', errors: { pin: 'Bad PIN' } })
  })

  it('says it cannot reach the shop when the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')))
    await expect(api('/x')).rejects.toMatchObject({ status: 0 })
  })

  it('waits for the security cookie: Safari shows it a moment after the answer', async () => {
    const page = { cookie: '' }; vi.stubGlobal('document', page)
    const fetch = vi.fn().mockImplementationOnce(async () => { setTimeout(() => { page.cookie = 'XSRF-TOKEN=late' }, 30); return reply(204) }).mockResolvedValueOnce(reply(200, {}))
    vi.stubGlobal('fetch', fetch)
    await api('/auth/login', { method: 'POST', body: {} })
    expect(fetch.mock.calls[1][1].headers['X-XSRF-TOKEN']).toBe('late')
  })

  it('refreshes an expired access token once and retries', async () => {
    vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=abc' })
    setSession({ accessToken: 'old' })
    const fetch = vi.fn().mockResolvedValueOnce(reply(401)).mockResolvedValueOnce(reply(200, { accessToken: 'new' })).mockResolvedValueOnce(reply(200, { ok: 2 }))
    vi.stubGlobal('fetch', fetch)
    await expect(api('/x')).resolves.toEqual({ ok: 2 })
    expect(fetch.mock.calls[1][0]).toBe('/api/auth/refresh')
    expect(fetch.mock.calls[1][1].headers['X-XSRF-TOKEN']).toBe('abc')
    expect(fetch.mock.calls[2][1].headers.Authorization).toBe('Bearer new')
  })
})
