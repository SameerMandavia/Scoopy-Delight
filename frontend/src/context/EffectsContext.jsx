import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const EffectsContext = createContext(null)
const TRAIL_KEY = 'scoopy-delight:trail'
const CHEF_KEY = 'scoopy-delight:chef'
const MOTION_KEY = 'scoopy-delight:motion'
const MQ = '(prefers-reduced-motion: reduce)'

export function EffectsProvider({ children }) {
  const [trail, setTrail] = useState(() => {
    try { return localStorage.getItem(TRAIL_KEY) !== 'off' } catch { return true }
  })
  const [chef, setChef] = useState(() => {
    try { return localStorage.getItem(CHEF_KEY) !== 'off' } catch { return true }
  })
  // the visitor's own "reduce animations" choice, on top of the operating-system setting
  const [userReduce, setUserReduce] = useState(() => {
    try { return localStorage.getItem(MOTION_KEY) === 'reduced' } catch { return false }
  })
  const [systemReduce, setSystemReduce] = useState(() => window.matchMedia(MQ).matches)

  useEffect(() => {
    const mq = window.matchMedia(MQ)
    const on = (e) => setSystemReduce(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    try { localStorage.setItem(TRAIL_KEY, trail ? 'on' : 'off') } catch { /* ignore */ }
  }, [trail])
  useEffect(() => {
    try { localStorage.setItem(CHEF_KEY, chef ? 'on' : 'off') } catch { /* ignore */ }
  }, [chef])
  useEffect(() => {
    try { localStorage.setItem(MOTION_KEY, userReduce ? 'reduced' : 'full') } catch { /* ignore */ }
  }, [userReduce])

  const reduceMotion = systemReduce || userReduce
  // CSS hooks onto this attribute so the same "no motion" rules apply to a manual choice
  useEffect(() => { document.documentElement.dataset.motion = reduceMotion ? 'reduced' : 'full' }, [reduceMotion])

  const toggleChef = useCallback(() => setChef((c) => !c), [])
  const toggleTrail = useCallback(() => setTrail((t) => !t), [])
  const toggleMotion = useCallback(() => setUserReduce((r) => !r), [])
  const value = useMemo(
    () => ({ trail, toggleTrail, reduceMotion, systemReduce, toggleMotion, chef, toggleChef }),
    [trail, toggleTrail, reduceMotion, systemReduce, toggleMotion, chef, toggleChef],
  )
  return <EffectsContext.Provider value={value}>{children}</EffectsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useEffects = () => {
  const ctx = useContext(EffectsContext)
  if (!ctx) throw new Error('useEffects must be used inside <EffectsProvider>')
  return ctx
}
