import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ensureAdmin, login as doLogin, signup as doSignup, clearSession, sessionUser } from '../utils/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => sessionUser())
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let live = true
    ensureAdmin().finally(() => { if (live) { setUser(sessionUser()); setReady(true) } })
    return () => { live = false }
  }, [])

  const login = useCallback(async (v) => { const r = await doLogin(v); if (r.ok) setUser(r.user); return r }, [])
  const signup = useCallback(async (v) => { const r = await doSignup(v); if (r.ok) setUser(r.user); return r }, [])
  const logout = useCallback(() => { clearSession(); setUser(null) }, [])
  const value = useMemo(() => ({ user, ready, isAdmin: user?.role === 'admin', login, signup, logout }), [user, ready, login, signup, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
