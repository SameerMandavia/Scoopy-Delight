import { useCallback, useEffect, useState } from 'react'
import { api } from '../utils/api'

/** GET with loading and error state. Pass null to wait; `every` (ms) keeps it fresh. */
export default function useApi(path, { every } = {}) {
  const [state, setState] = useState({ path: null, data: null, error: null })
  const [turn, setTurn] = useState(0)
  const reload = useCallback(() => setTurn((t) => t + 1), [])

  useEffect(() => {
    if (!path) return undefined
    let live = true
    const load = () => api(path).then(
      (data) => { if (live) setState({ path, data, error: null }) },
      // a failed background poll keeps what is already on screen
      (error) => { if (live) setState((s) => (s.path === path && s.data ? s : { path, data: null, error })) },
    )
    load()
    const timer = every ? setInterval(() => { if (document.visibilityState === 'visible') load() }, every) : null
    return () => { live = false; clearInterval(timer) }
  }, [path, every, turn])

  const fresh = state.path === path
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, loading: !!path && !fresh, reload }
}
