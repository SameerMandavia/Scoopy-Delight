import { useEffect, useRef, useState } from 'react'
import { animate, useInView } from 'framer-motion'
import { useEffects } from '../context/EffectsContext'

/** Counts from 0 to `to` the first time it scrolls into view. */
export default function CountUp({ to, suffix = '', duration = 1.6 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const { reduceMotion: reduce } = useEffects()
  const [n, setN] = useState(0)

  useEffect(() => {
    if (!inView) return
    if (reduce) { setN(to); return }
    const controls = animate(0, to, { duration, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => controls.stop()
  }, [inView, reduce, to, duration])

  return <span ref={ref}>{n.toLocaleString('en-IN')}{suffix}</span>
}
