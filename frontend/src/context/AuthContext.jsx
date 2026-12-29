import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { login as doLogin, signup as doSignup, logout as doLogout, restoreSession } from '../utils/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [left, setLeft] = useState(false) // logged out on purpose, not because the session ended

  useEffect(() => {
    let live = true
    restoreSession().then((u) => { if (live) { setUser(u); setReady(true) } })
    const lost = () => setUser(null)
    window.addEventListener('sd:session-lost', lost)
    return () => { live = false; window.removeEventListener('sd:session-lost', lost) }
  }, [])

  const login = useCallback(async (v) => { const r = await doLogin(v); if (r.ok) { setUser(r.user); setLeft(false) }; return r }, [])
  const signup = useCallback(async (v) => { const r = await doSignup(v); if (r.ok) { setUser(r.user); setLeft(false) }; return r }, [])
  const logout = useCallback(() => { setUser(null); setLeft(true); doLogout() }, [])
  const value = useMemo(() => ({ user, ready, left: left && !user, isAdmin: user?.role === 'admin', isKitchen: user?.role === 'kitchen', login, signup, logout }), [user, ready, left, login, signup, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
