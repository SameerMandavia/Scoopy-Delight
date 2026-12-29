// The one place that talks to the backend. Everything goes to /api on our own origin (Vite proxies it).
const HINT = 'scoopy-delight:signed-in:v1' // only says "try to restore a session"; it holds no secret

let accessToken = null // kept in memory on purpose: nothing a script can read from storage

/** What to show for a failed request: the problem of each field, or the one message. `tr` puts it in the app's language. */
export const errorText = (e, tr) => (e.errors ? Object.values(e.errors).map(tr).join(' ') : tr(e.message))

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors // { field: message } for validation problems
  }
}

const OFFLINE = 'We can’t reach the shop right now. Check your connection and try again.'

const readCookie = (name) => document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1)

/** Safari shows a new cookie to the page a moment after the answer arrived, so look again for up to a second. */
async function csrfToken() {
  if (!readCookie('XSRF-TOKEN')) {
    const res = await fetch('/api/auth/csrf').catch(() => null)
    for (let i = 0; res?.ok && i < 50 && !readCookie('XSRF-TOKEN'); i++) await new Promise((r) => setTimeout(r, 20))
  }
  return readCookie('XSRF-TOKEN') ?? ''
}

async function send(path, { method = 'GET', body, headers = {} } = {}) {
  const h = { ...headers }
  if (accessToken) h.Authorization = `Bearer ${accessToken}`
  if (body !== undefined) h['Content-Type'] = 'application/json'
  if (method !== 'GET' && path.startsWith('/auth/')) {
    h['X-XSRF-TOKEN'] = await csrfToken()
  }
  try {
    return await fetch(`/api${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, OFFLINE)
  }
}

async function toError(res) {
  const problem = await res.json().catch(() => null)
  return new ApiError(res.status, problem?.detail ?? (res.status >= 500 ? OFFLINE : 'That did not work.'), problem?.errors)
}

/** The last answers for the staff pages, so a section that was open before shows at once. Only in memory, and gone after logging out. */
const seen = new Map()
export const recall = (path) => seen.get(path) ?? null
export function remember(path, data) {
  if (!path.startsWith('/admin/') || !accessToken) return
  seen.delete(path)
  seen.set(path, data)
  if (seen.size > 40) seen.delete(seen.keys().next().value)
}

export function setSession(auth) {
  if (!auth) seen.clear()
  accessToken = auth?.accessToken ?? null
  try {
    if (auth) localStorage.setItem(HINT, '1')
    else localStorage.removeItem(HINT)
  } catch { /* storage blocked: session lasts until reload */ }
}
export const mayHaveSession = () => { try { return localStorage.getItem(HINT) === '1' } catch { return false } }

let refreshing = null
/** Swaps the refresh cookie for a new access token. One at a time, across tabs too: each token works once. */
export function refreshSession() {
  const run = async () => {
    const res = await send('/auth/refresh', { method: 'POST' })
    if (!res.ok) {
      if (res.status === 401) setSession(null)
      throw await toError(res)
    }
    const auth = await res.json()
    setSession(auth)
    return auth
  }
  refreshing ??= (globalThis.navigator?.locks ? navigator.locks.request('sd-refresh', run) : run()).finally(() => { refreshing = null })
  return refreshing
}

/** JSON request. An expired access token is refreshed once, silently. `raw: true` returns the Response. */
export async function api(path, options = {}) {
  const hadToken = !!accessToken
  let res = await send(path, options)
  if (res.status === 401 && hadToken && !path.startsWith('/auth/login')) {
    try {
      await refreshSession()
    } catch (e) {
      if (e.status === 401) window.dispatchEvent(new CustomEvent('sd:session-lost'))
      throw e
    }
    res = await send(path, options)
  }
  if (!res.ok) throw await toError(res)
  if (options.raw) return res
  const text = await res.text() // some successful replies (201, 204) have no body
  return text ? JSON.parse(text) : null
}
