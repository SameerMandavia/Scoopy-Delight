import { useEffect, useState } from 'react'

/** True for `ms` after mount and whenever `key` changes, so skeletons can show briefly (like a real data fetch). */
export default function useBriefLoading(key, ms = 350) {
  const [state, setState] = useState({ key, loading: true })
  useEffect(() => {
    setState({ key, loading: true })
    const t = setTimeout(() => setState({ key, loading: false }), ms)
    return () => clearTimeout(t)
  }, [key, ms])
  return state.loading || state.key !== key
}
