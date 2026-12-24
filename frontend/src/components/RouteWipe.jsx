import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useEffects } from '../context/EffectsContext'
import { useLocation } from 'react-router-dom'

/**
 * A gradient panel with a wavy leading edge and a rolling scoop sweeps across the screen on every
 * route change. It reaches full cover at ~0.34s, exactly when the old page has finished fading out
 * and the new one mounts, so the swap happens behind the wipe.
 */
export default function RouteWipe() {
  const { pathname } = useLocation()
  const { reduceMotion: reduce } = useEffects()
  const first = useRef(true)
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (first.current) { first.current = false; return }
    setRun((r) => r + 1)
  }, [pathname])

  if (reduce || run === 0) return null
  return (
    <motion.div
      key={run}
      className="route-wipe"
      aria-hidden="true"
      initial={{ x: '-108%' }}
      animate={{ x: ['-108%', '0%', '108%'] }}
      transition={{ duration: 0.8, times: [0, 0.43, 1], ease: ['easeIn', 'easeOut'] }}
    >
      <div className="wipe-body" />
      <svg className="wipe-edge" viewBox="0 0 80 800" preserveAspectRatio="none" focusable="false">
        <path d="M0,0 L70,0 Q30,50 70,100 T70,200 T70,300 T70,400 T70,500 T70,600 T70,700 T70,800 L0,800 Z" />
      </svg>
      <motion.div className="wipe-scoop" animate={{ rotate: 540 }} transition={{ duration: 0.8, ease: 'linear' }}>
        <svg viewBox="0 0 120 150" width="120" height="150" focusable="false">
          <polygon points="30,70 90,70 60,148" fill="#e4a95a" />
          <path d="M38,86 L82,86 M46,106 L74,106" stroke="#c88838" strokeWidth="3" opacity=".6" />
          <circle cx="60" cy="48" r="40" fill="#fff3d6" />
          <circle cx="60" cy="48" r="40" fill="none" stroke="#fff" strokeWidth="3" opacity=".5" />
          <ellipse cx="46" cy="32" rx="9" ry="5" fill="#fff" opacity=".8" transform="rotate(-30 46 32)" />
          <circle cx="60" cy="8" r="8" fill="#e53950" />
        </svg>
      </motion.div>
    </motion.div>
  )
}
