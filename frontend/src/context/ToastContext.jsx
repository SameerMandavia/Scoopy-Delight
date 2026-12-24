import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const ToastContext = createContext(null)
const DURATION = 5000
const DURATION_WITH_ACTIONS = 9000 // give people time to read and reach "Undo"
const RESUME = 3000
const MAX = 3

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)
  const timers = useRef(new Map())

  const stop = useCallback((id) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const dismiss = useCallback((id) => {
    stop(id)
    setToasts((t) => t.filter((x) => x.id !== id))
  }, [stop])

  const schedule = useCallback((id, ms) => {
    stop(id)
    timers.current.set(id, setTimeout(() => dismiss(id), ms))
  }, [stop, dismiss])

  /** show({ message, actions: [{ label, onClick }] }) - actions dismiss the toast after running. */
  const show = useCallback(
    ({ message, actions = [] }) => {
      const id = nextId.current++
      setToasts((t) => [...t.slice(-(MAX - 1)), { id, message, actions }])
      schedule(id, actions.length ? DURATION_WITH_ACTIONS : DURATION)
      return id
    },
    [schedule],
  )

  // hovering or focusing a toast pauses its timer, so it can't vanish under the pointer or keyboard focus
  const pause = useCallback((id) => stop(id), [stop])
  const resume = useCallback((id) => schedule(id, RESUME), [schedule])

  const clear = useCallback(() => {
    timers.current.forEach((t) => clearTimeout(t))
    timers.current.clear()
    setToasts((t) => (t.length ? [] : t))
  }, [])

  useEffect(() => {
    const map = timers.current
    return () => map.forEach((t) => clearTimeout(t))
  }, [])

  const value = useMemo(() => ({ toasts, show, dismiss, clear, pause, resume }), [toasts, show, dismiss, clear, pause, resume])
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
