import fs from 'node:fs'

export const URL_ = process.env.E2E_URL
export const ADMIN = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD }
const LOG = 'results/api-log.jsonl'
fs.mkdirSync('results', { recursive: true })

const hide = (text) => text.replace(/("(?:accessToken|password)"\s*:\s*")[^"]*/g, '$1***')
/** Anything that should never reach a client. */
export const LEAK = /Exception|\bat (?:com|org|java|jakarta)\.|org\.(?:spring|hibernate|postgres)|SQLState|password_hash|SELECT .* FROM|constraint \[/i

/** One request, written to the log. */
export async function call(method, path, { token, body, raw, headers = {}, cookie } = {}) {
  const h = { ...headers }
  if (token) h.Authorization = `Bearer ${token}`
  if (cookie) h.Cookie = cookie
  const payload = raw ?? (body === undefined ? undefined : JSON.stringify(body))
  if (payload !== undefined && !h['Content-Type']) h['Content-Type'] = 'application/json'
  const res = await fetch(URL_ + path, { method, headers: h, body: payload })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* not JSON */ }
  fs.appendFileSync(LOG, JSON.stringify({ method, path, as: token ? 'user' : 'guest', request: payload ? hide(payload).slice(0, 600) : undefined, status: res.status, response: hide(text).slice(0, 600), leak: LEAK.test(text) || undefined }) + '\n')
  return { status: res.status, json, text, headers: res.headers, cookies: res.headers.getSetCookie() }
}

export async function auth(path, body, extraCookie = '') {
  const csrf = (await call('GET', '/api/auth/csrf')).cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith('XSRF-TOKEN='))
  return call('POST', `/api/auth/${path}`, { body, cookie: [csrf, extraCookie].filter(Boolean).join('; '), headers: { 'X-XSRF-TOKEN': csrf.split('=')[1] } })
}

let n = 0
export const email = () => `qa${Date.now()}${process.pid}${n++}@example.com`
export const PASSWORD = 'Secret123'
export async function newCustomer(name = 'Asha Rao') {
  const address = email()
  const r = await auth('signup', { name, email: address, password: PASSWORD })
  if (r.status !== 201) throw new Error(`signup failed: ${r.status} ${r.text}`)
  return { email: address, token: r.json.accessToken, id: r.json.user.id, refresh: r.cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith('sd_refresh=')) }
}
/** A login for the kitchen, made by the admin. */
export async function newKitchen(name = 'Ravi Kitchen') {
  const mail = email(), made = await call('POST', '/api/admin/staff', { token: await adminToken(), body: { name, email: mail, password: PASSWORD } })
  if (made.status !== 201) throw new Error(`kitchen login failed: ${made.status} ${made.text}`)
  const r = await auth('login', { email: mail, password: PASSWORD })
  return { id: made.json.id, name, email: mail, token: r.json.accessToken, refresh: r.cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith('sd_refresh=')) }
}
export const adminToken = async () => (await auth('login', ADMIN)).json.accessToken

export const order = (over = {}) => ({ customerName: 'Asha Rao', phone: '9876543210', address: '12 Rose Lane, Indiranagar', pin: '560038', items: [{ flavourId: 'mint-chip', size: 'small', qty: 1 }], ...over })
export const place = (body, { token, key = crypto.randomUUID() } = {}) => call('POST', '/api/orders', { token, body, headers: { 'Idempotency-Key': key } })
export const address = (over = {}) => ({ label: 'Home', customerName: 'Asha Rao', phone: '9876543210', address: '12 Rose Lane, Indiranagar', pin: '560038', isDefault: false, ...over })
export const rules = (over = {}) => ({ percent: 20, active: true, minOrder: 0, expiresOn: null, usageLimit: null, ...over })
export const code = () => `Q${Date.now().toString(36)}${n++}`.toUpperCase()
