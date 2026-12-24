import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffects } from '../context/EffectsContext'

const KEY = 'scoopy-delight:splash'
const SCOOPS = [
  { c: '#ffc83d', y: 112, d: 0.55 },
  { c: '#7fdcb5', y: 78, d: 0.95 },
  { c: '#ff8fb1', y: 44, d: 1.35 },
]

/** First-visit-per-session loading screen: a cone builds itself scoop by scoop. Skipped for reduced motion. */
export default function SplashScreen() {
  const { reduceMotion } = useEffects()
  const [show, setShow] = useState(() => {
    try { return !sessionStorage.getItem(KEY) } catch { return false }
  })

  useEffect(() => {
    if (!show) return undefined
    try { sessionStorage.setItem(KEY, '1') } catch { /* ignore */ }
    const t = setTimeout(() => setShow(false), reduceMotion ? 0 : 2300)
    return () => clearTimeout(t)
  }, [show, reduceMotion])

  return (
    <AnimatePresence>
      {show && !reduceMotion && (
        <motion.div className="splash" role="status" aria-label="Loading Scoopy Delight" initial={{ opacity: 1 }} exit={{ y: '-100%' }} transition={{ duration: 0.6, ease: [0.7, 0, 0.3, 1] }}>
          <svg viewBox="0 0 120 190" width="150" height="238" aria-hidden="true">
            <motion.path d="M30 100 L90 100 L60 180 Z" fill="#e8a24a" stroke="#c9803a" strokeWidth="3" strokeLinejoin="round"
              initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }} />
            {SCOOPS.map((s, i) => (
              <motion.g key={i} initial={{ y: -260, scaleY: 1 }} animate={{ y: 0, scaleY: [1, 0.78, 1.08, 1] }}
                transition={{ y: { type: 'spring', stiffness: 170, damping: 11, delay: s.d }, scaleY: { delay: s.d + 0.3, duration: 0.45 } }} style={{ transformOrigin: `60px ${s.y + 24}px` }}>
                <circle cx="60" cy={s.y} r="30" fill={s.c} />
                <ellipse cx="50" cy={s.y - 10} rx="8" ry="5" fill="#fff" opacity=".35" />
              </motion.g>
            ))}
            <motion.circle cx="60" cy="14" r="8" fill="#c42a64" initial={{ y: -200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 10, delay: 1.75 }} />
          </svg>
          <motion.p className="splash-title" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.5 }}>Scoopy Delight</motion.p>
          <div className="splash-bar" aria-hidden="true"><span /></div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
