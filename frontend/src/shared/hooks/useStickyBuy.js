import { useEffect, useState } from 'react'

/** Phones: true while the main button (`ref`) is off screen, so the price and button can stick to the bottom instead. */
export default function useStickyBuy(ref, enabled = true) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!enabled || !el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [ref, enabled])
  return enabled && !visible
}
