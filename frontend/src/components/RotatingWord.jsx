import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSeason } from '../context/SeasonContext'
import { getSeason } from '../data/seasons'
import { useEffects } from '../context/EffectsContext'


/**
 * Cycles through a few phrases once, then settles on the first - so it never moves forever
 * (WCAG 2.2.2). With reduced motion it simply stays put. Hidden from screen readers; the
 * heading carries the full sentence.
 */
export default function RotatingWord() {
  const { reduceMotion } = useEffects()
  const { season } = useSeason()
  const WORDS = getSeason(season).words
  const [i, setI] = useState(0)
  useEffect(() => { setI(0) }, [season])

  useEffect(() => {
    if (reduceMotion || i >= WORDS.length - 1) return
    const t = setTimeout(() => setI((n) => n + 1), i === 0 ? 3200 : 2100)
    return () => clearTimeout(t)
  }, [i, reduceMotion, WORDS.length])

  // The gradient (background-clip:text) lives on the animated span itself: clipped text can stop painting
  // when it sits inside a transformed, composited child.
  return (
    <span className="rot-word" aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={WORDS[i] + i} className="rot-word-in grad" initial={{ y: '70%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-70%', opacity: 0 }} transition={{ duration: 0.26, ease: 'easeOut' }}>
          {WORDS[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
