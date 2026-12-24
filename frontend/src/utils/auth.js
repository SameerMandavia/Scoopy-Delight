// DEMO AUTH: accounts live in this browser's localStorage. Passwords are salted + PBKDF2-hashed, but anyone with
// access to the browser can still read or edit storage, so this is NOT real security. Swap these functions for
// calls to a real backend before launch; the rest of the app only talks to AuthContext.
const USERS = 'scoopy-delight:users:v1'
const SESSION = 'scoopy-delight:session:v1'

export const DEMO_ADMIN = { name: 'Shop Admin', email: 'admin@scoopy.demo', password: 'Admin@123' }

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function hash(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: 100000 }, key, 256))
}
const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)))

const read = () => { try { const v = JSON.parse(localStorage.getItem(USERS)); return Array.isArray(v) ? v : [] } catch { return [] } }
const write = (list) => { try { localStorage.setItem(USERS, JSON.stringify(list)) } catch { /* storage blocked */ } }

export const publicUser = (u) => (u ? { id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt } : null)
export const listUsers = () => read().map(publicUser)

async function create({ name, email, password, role }) {
  const salt = newSalt()
  const user = { id: crypto.randomUUID(), name: name.trim(), email: email.trim().toLowerCase(), role, createdAt: Date.now(), salt, hash: await hash(password, salt) }
  write([...read(), user])
  return user
}

let seeding = null
export function ensureAdmin() {
  // one shared promise: React StrictMode runs effects twice and must not create two admins
  seeding ??= (async () => { if (!read().some((u) => u.role === 'admin')) await create({ ...DEMO_ADMIN, role: 'admin' }) })()
  return seeding
}

export async function signup({ name, email, password }) {
  if (read().some((u) => u.email === email.trim().toLowerCase())) return { ok: false, error: 'An account with this email already exists.', field: 'email' }
  const user = await create({ name, email, password, role: 'customer' })
  setSession(user.id)
  return { ok: true, user: publicUser(user) }
}

let fails = 0
let lockedUntil = 0
export async function login({ email, password }) {
  if (Date.now() < lockedUntil) return { ok: false, error: `Too many attempts. Try again in ${Math.ceil((lockedUntil - Date.now()) / 1000)}s.` }
  const u = read().find((x) => x.email === email.trim().toLowerCase())
  const good = u && (await hash(password, u.salt)) === u.hash
  if (!good) {
    if (++fails >= 5) { lockedUntil = Date.now() + 30000; fails = 0 }
    return { ok: false, error: 'Incorrect email or password.' }
  }
  fails = 0
  setSession(u.id)
  return { ok: true, user: publicUser(u) }
}

export const setSession = (id) => { try { localStorage.setItem(SESSION, id) } catch { /* ignore */ } }
export const clearSession = () => { try { localStorage.removeItem(SESSION) } catch { /* ignore */ } }
export const sessionUser = () => {
  try { return publicUser(read().find((u) => u.id === localStorage.getItem(SESSION))) } catch { return null }
}

export const validateSignup = ({ name, email, password, confirm }) => {
  const e = {}
  if (!name.trim()) e.name = 'Please enter your name.'
  else if (name.trim().length < 2) e.name = 'Name must be at least 2 characters.'
  if (!email.trim()) e.email = 'Please enter your email.'
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email address.'
  if (!password) e.password = 'Please choose a password.'
  else if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) e.password = 'Use at least 8 characters with a letter and a number.'
  if (confirm !== password) e.confirm = 'Passwords do not match.'
  return e
}
export const validateLogin = ({ email, password }) => {
  const e = {}
  if (!email.trim()) e.email = 'Please enter your email.'
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email address.'
  if (!password) e.password = 'Please enter your password.'
  return e
}
