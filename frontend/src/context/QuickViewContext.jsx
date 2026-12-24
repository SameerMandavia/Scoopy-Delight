import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const QuickViewContext = createContext(null)

export function QuickViewProvider({ children }) {
  const [state, setState] = useState({ flavour: null, origin: null, show: false })

  /** `originEl` is the card image the modal should grow out of. */
  const openQuickView = useCallback((flavour, originEl) => {
    const r = originEl?.getBoundingClientRect()
    const origin = r
      ? { dx: r.left + r.width / 2 - window.innerWidth / 2, dy: r.top + r.height / 2 - window.innerHeight / 2, scale: Math.min(0.9, Math.max(0.35, r.width / 560)) }
      : null
    setState({ flavour, origin, show: true })
  }, [])
  const closeQuickView = useCallback(() => setState((s) => ({ ...s, show: false })), [])

  const value = useMemo(() => ({ ...state, openQuickView, closeQuickView }), [state, openQuickView, closeQuickView])
  return <QuickViewContext.Provider value={value}>{children}</QuickViewContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useQuickView = () => {
  const ctx = useContext(QuickViewContext)
  if (!ctx) throw new Error('useQuickView must be used inside <QuickViewProvider>')
  return ctx
}
