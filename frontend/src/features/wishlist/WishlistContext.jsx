import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useToast } from '@/shared/context/ToastContext'
import { api } from '@/shared/utils/api'
import { getFlavour } from '@/shared/data/flavours'

const WishlistContext = createContext(null)
const KEY = 'scoopy-delight:wishlist:v1'

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(raw) ? raw.filter(getFlavour) : []
  } catch {
    return []
  }
}

const PATH = '/me/favourites'
const put = (id, on) => api(`${PATH}/${encodeURIComponent(id)}`, { method: on ? 'PUT' : 'DELETE' })

/** Guests keep favourites in this browser. Signed-in users keep them on the server. */
export function WishlistProvider({ children }) {
  const { user } = useAuth()
  const { show } = useToast()
  const { version } = useCatalog()
  const [local, setLocal] = useState(load)
  const [server, setServer] = useState([])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(local)) } catch { /* ignore */ }
  }, [local])

  // on login: move the hearts collected as a guest into the account, then read the account's list
  useEffect(() => {
    setServer([])
    if (!user) return undefined
    let live = true
    const open = async () => {
      const guest = load()
      await Promise.all(guest.map((id) => put(id, true)))
      if (guest.length && live) setLocal([])
      const list = await api(PATH)
      if (live) setServer(list)
    }
    open().catch(() => { /* offline: the guest list stays for next time */ })
    return () => { live = false }
  }, [user])

  const ids = user ? server : local
  const toggle = useCallback((id) => {
    const flip = (cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])
    if (!user) return setLocal(flip)
    const on = !server.includes(id)
    setServer(flip) // show it at once, undo if the server says no
    put(id, on).catch((e) => { setServer(flip); show({ message: e.message }) })
  }, [user, server, show])
  const value = useMemo(() => ({ ids, count: ids.filter((id) => !getFlavour(id)?.hidden).length, has: (id) => ids.includes(id), toggle }), [ids, toggle, version]) // eslint-disable-line react-hooks/exhaustive-deps
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside <WishlistProvider>')
  return ctx
}
