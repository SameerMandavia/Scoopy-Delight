import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const ReviewsContext = createContext(null)
const KEY = 'scoopy-delight:reviews:v1'

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  } catch {
    return {}
  }
}

export function ReviewsProvider({ children }) {
  const [byFlavour, setByFlavour] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(byFlavour)) } catch { /* ignore */ }
  }, [byFlavour])

  const reviewsFor = useCallback((id) => byFlavour[id] ?? [], [byFlavour])

  const addReview = useCallback((id, { name, rating, text }) => {
    const review = { id: `r-${Date.now()}`, name: name.trim(), rating, text: text.trim(), date: new Date().toISOString() }
    setByFlavour((cur) => ({ ...cur, [id]: [review, ...(cur[id] ?? [])] }))
  }, [])

  const removeReview = useCallback((id, reviewId) => {
    setByFlavour((cur) => ({ ...cur, [id]: (cur[id] ?? []).filter((r) => r.id !== reviewId) }))
  }, [])

  /** The flavour's published rating blended with the reviews written in this browser. */
  const ratingOf = useCallback(
    (flavour) => {
      const mine = byFlavour[flavour.id] ?? []
      const count = flavour.reviews + mine.length
      const sum = flavour.rating * flavour.reviews + mine.reduce((s, r) => s + r.rating, 0)
      return { value: Math.round((sum / count) * 10) / 10, count }
    },
    [byFlavour],
  )

  const value = useMemo(() => ({ reviewsFor, addReview, removeReview, ratingOf }), [reviewsFor, addReview, removeReview, ratingOf])
  return <ReviewsContext.Provider value={value}>{children}</ReviewsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useReviews = () => {
  const ctx = useContext(ReviewsContext)
  if (!ctx) throw new Error('useReviews must be used inside <ReviewsProvider>')
  return ctx
}
