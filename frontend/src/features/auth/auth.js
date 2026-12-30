// Accounts live on the server. The browser keeps a short-lived token in memory and an HttpOnly refresh cookie.
import { api, ApiError, mayHaveSession, refreshSession, setSession } from '@/shared/utils/api'

/** Server user -> the shape the screens use. */
export const toUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role.toLowerCase(), createdAt: Date.parse(u.createdAt) })

async function open(path, body) {
  try {
    const auth = await api(path, { method: 'POST', body })
    setSession(auth)
    return { ok: true, user: toUser(auth.user) }
  } catch (e) {
    if (!(e instanceof ApiError)) throw e
    return { ok: false, error: e.message, fields: e.errors, field: e.status === 409 ? 'email' : undefined }
  }
}

export const signup = ({ name, email, password }) => open('/auth/signup', { name, email, password })
export const login = ({ email, password }) => open('/auth/login', { email, password })

/** After a page reload: the refresh cookie brings the session back. */
export async function restoreSession() {
  if (!mayHaveSession()) return null
  try { return toUser((await refreshSession()).user) } catch { return null }
}

export async function logout() {
  try { await api('/auth/logout', { method: 'POST' }) } catch { /* offline: the cookie expires on its own */ }
  setSession(null)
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
