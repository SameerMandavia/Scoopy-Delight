import { useCallback, useEffect, useState } from 'react'
import { api, recall, remember } from '../utils/api'

/** GET with loading and error state. Pass null to wait; `every` (ms) keeps it fresh. `keep`: while another path loads, the old data stays and `stale` is true. */
export default function useApi(path, { every, keep } = {}) {
  const [state, setState] = useState({ path: null, data: null, error: null })
  const [turn, setTurn] = useState(0)
  const reload = useCallback(() => setTurn((t) => t + 1), [])

  useEffect(() => {
    if (!path) return undefined
    let live = true
    const load = () => api(path).then(
      (data) => { remember(path, data); if (live) setState({ path, data, error: null }) },
      // a failed background poll keeps what is already on screen
      (error) => { if (live) setState((s) => (s.path === path && s.data ? s : { path, data: null, error })) },
    )
    load()
    const timer = every ? setInterval(() => { if (document.visibilityState === 'visible') load() }, every) : null
    return () => { live = false; clearInterval(timer) }
  }, [path, every, turn])

  const fresh = state.path === path
  const known = fresh ? state.data : path && recall(path)
  const stale = !!keep && !fresh && !known && !!state.data
  const data = stale ? state.data : known
  return { data, error: fresh ? state.error : null, loading: !!path && !fresh && !data, stale, reload }
}
