import { useId } from 'react'
import { motion } from 'framer-motion'
import { useEffects } from '../context/EffectsContext'

// 24 gentle waves; stretched horizontally by preserveAspectRatio="none", stroke kept constant by non-scaling-stroke
const WAVE = 'M0,8 ' + Array.from({ length: 24 }, (_, i) => `Q${i * 8 + 2},0 ${i * 8 + 4},8 T${i * 8 + 8},8`).join(' ')

/** Section heading whose squiggle underline draws itself the first time it scrolls into view. */
export default function SectionTitle({ id, eyebrow, children, className = '' }) {
  const gid = useId()
  const { reduceMotion: reduce } = useEffects()
  return (
    <h2 id={id} className={`section-title ${className}`}>
      {eyebrow && <small>{eyebrow}</small>}
      <span className="title-text">
        {children}
        <svg className="squiggle" viewBox="0 0 192 16" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={gid} x1="0" x2="1">
              <stop offset="0" stopColor="#ff8fb1" />
              <stop offset=".5" stopColor="#ffc83d" />
              <stop offset="1" stopColor="#8e7cf0" />
            </linearGradient>
          </defs>
          <motion.path
            d={WAVE}
            fill="none"
            stroke={`url(#${gid})`}
            strokeWidth="4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0.2 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 1.1, ease: 'easeInOut', delay: 0.2 }}
          />
        </svg>
      </span>
    </h2>
  )
}
