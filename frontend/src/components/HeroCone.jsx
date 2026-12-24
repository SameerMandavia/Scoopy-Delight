import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useAnimationControls } from 'framer-motion'
import { FLAVOURS } from '../data/flavours'
import { useSeason } from '../context/SeasonContext'
import { useEffects } from '../context/EffectsContext'
import { useSound } from '../context/SoundContext'
import { sparkle } from '../utils/effects'

const POSITIONS = ['bottom', 'middle', 'top']
const CENTRES = [300, 215, 130] // bottom -> top
const START = ['mint-chip', 'strawberry-swirl', 'vanilla-bean'] // bottom -> top, matches the original illustration
const flavourIdx = (id) => FLAVOURS.findIndex((f) => f.id === id)

const STAR = 'M0,-11 Q1,-1 11,0 Q1,1 0,11 Q-1,1 -11,0 Q-1,-1 0,-11Z'
const SPARKLES = [
  { x: 58, y: 92, s: 1.1, d: 0 }, { x: 345, y: 150, s: 0.9, d: 0.7 }, { x: 70, y: 330, s: 0.8, d: 1.3 },
  { x: 340, y: 395, s: 1, d: 0.4 }, { x: 205, y: 12, s: 0.9, d: 1.8 },
]

const box = { transformBox: 'fill-box', transformOrigin: 'center bottom' }

function Scoop({ i, color, label, onPick, controls }) {
  const cy = CENTRES[i]
  return (
    // outer: drop-in entrance. inner: squish when picked.
    <motion.g
      initial={{ y: -300, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 170, damping: 11, delay: 0.25 + i * 0.2 }}
    >
      <motion.g
        animate={controls}
        whileTap={{ scaleY: 0.9, scaleX: 1.06 }}
        style={box}
        className="hero-scoop"
        role="button"
        tabIndex={0}
        aria-label={label}
        onClick={(e) => onPick(i, e.currentTarget)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i, e.currentTarget) } }}
      >
        <motion.circle cx="200" cy={cy} r={i === 2 ? 74 : 80} initial={{ fill: color }} animate={{ fill: color }} transition={{ duration: 0.35 }} />
        <ellipse cx="160" cy={cy - 30} rx="17" ry="9" fill="#fff" opacity=".5" transform={`rotate(-30 160 ${cy - 30})`} />
        {/* scalloped bottom edge */}
        <motion.path d={`M120,${cy + 28} q16,26 32,4 q16,26 32,2 q16,26 32,0 q16,24 32,-2 q16,24 32,-4`} initial={{ fill: color }} animate={{ fill: color }} transition={{ duration: 0.35 }} />
      </motion.g>
    </motion.g>
  )
}

/** Interactive hero cone: scoops drop in on load, click/press one to change its flavour. */
export default function HeroCone() {
  const [picks, setPicks] = useState(START)
  const [note, setNote] = useState('')
  const { reduceMotion } = useEffects()
  const { season } = useSeason()
  const { play } = useSound()
  const c0 = useAnimationControls()
  const c1 = useAnimationControls()
  const c2 = useAnimationControls()
  const controls = [c0, c1, c2]

  const colorOf = (id) => FLAVOURS[flavourIdx(id)].color
  const nameOf = (id) => FLAVOURS[flavourIdx(id)].name

  const pick = (i, el) => {
    const next = FLAVOURS[(flavourIdx(picks[i]) + 1) % FLAVOURS.length]
    setPicks((p) => p.map((id, j) => (j === i ? next.id : id)))
    setNote(`${POSITIONS[i]} scoop is now ${next.name}`)
    play('pop')
    controls[i].start({ scaleY: [1, 0.8, 1.1, 0.97, 1], scaleX: [1, 1.12, 0.94, 1.02, 1], transition: { duration: 0.5 } })
    if (!reduceMotion) {
      const r = el.getBoundingClientRect()
      sparkle(r.left + r.width / 2, r.top + r.height / 2, { count: 10, distance: 34 })
    }
  }

  const topFirst = [...picks].reverse()
  const topColor = colorOf(picks[2])

  return (
    <div className="hero-cone-wrap">
      <svg viewBox="0 0 400 560" className="hero-cone" role="group" aria-label="Interactive ice cream cone: press a scoop to change its flavour">
        <motion.g animate={{ rotate: [-1.6, 1.6, -1.6] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}>
          <motion.g initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
            <polygon points="125,340 275,340 200,548" fill="#e4a95a" />
            <path d="M143,372 L257,372 M158,414 L242,414 M174,456 L226,456 M125,340 L200,528 M275,340 L200,528 M200,340 L200,548" stroke="#c88838" strokeWidth="5" fill="none" opacity=".55" />
          </motion.g>

          {picks.map((id, i) => (
            <Scoop key={i} i={i} color={colorOf(id)} label={`Change ${POSITIONS[i]} scoop flavour, currently ${nameOf(id)}`} onPick={pick} controls={controls[i]} />
          ))}

          {/* melting drips from the top scoop, same colour as it */}
          {[[162, 34], [232, 24]].map(([x, h], i) => (
            <motion.rect
              key={x}
              x={x} width="15" rx="7.5" y="196" height={h}
              initial={{ fill: topColor, scaleY: 0 }}
              animate={{ fill: topColor, scaleY: [1, 1.6, 1] }}
              transition={{ fill: { duration: 0.35 }, scaleY: { duration: 3.4 + i, repeat: Infinity, ease: 'easeInOut', delay: 1.6 + i * 0.8 } }}
              style={{ transformBox: 'fill-box', transformOrigin: 'top', pointerEvents: 'none' }}
            />
          ))}

          {/* cherry lands last (a Santa hat in the Christmas theme) */}
          {season === 'christmas' ? (
            <motion.g initial={{ y: -320, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 9, delay: 1.05 }} style={{ pointerEvents: 'none' }}>
              <path d="M158,74 Q166,14 214,10 Q246,8 254,40 Q258,60 250,76 Z" fill="#c8283c" />
              <path d="M170,50 Q205,38 240,46" stroke="#a51d2f" strokeWidth="4" fill="none" opacity=".5" />
              <rect x="150" y="68" width="112" height="20" rx="10" fill="#fff" stroke="#e8e0f0" strokeWidth="2" />
              <circle cx="252" cy="34" r="13" fill="#fff" stroke="#e8e0f0" strokeWidth="2" />
              <g transform="translate(112 96) rotate(-24)"><path d="M0 40 V8 Q0 -6 14 -6 Q28 -6 28 8" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" /><path d="M0 40 V8 Q0 -6 14 -6 Q28 -6 28 8" fill="none" stroke="#c8283c" strokeWidth="9" strokeLinecap="round" strokeDasharray="6 7" /></g>
            </motion.g>
          ) : season === 'rainy' ? (
            <motion.g initial={{ y: -320, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 9, delay: 1.05 }} style={{ pointerEvents: 'none' }}>
              <path d="M200 20 V86" stroke="#6b5a7a" strokeWidth="5" strokeLinecap="round" />
              <path d="M200 86 q0 10 -10 10" stroke="#6b5a7a" strokeWidth="5" strokeLinecap="round" fill="none" />
              <path d="M120 62 Q124 6 200 4 Q276 6 280 62 Q260 48 240 62 Q220 48 200 62 Q180 48 160 62 Q140 48 120 62 Z" fill="#2f9cc4" />
              <path d="M200 4 Q172 10 166 58 M200 4 Q228 10 234 58" stroke="#1f7a9c" strokeWidth="3" fill="none" opacity=".6" />
              <path d="M142 30 Q160 14 184 10" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".5" />
            </motion.g>
          ) : (
          <motion.g initial={{ y: -320, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 9, delay: 1.05 }} style={{ pointerEvents: 'none' }}>
            <motion.g animate={{ y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 2 }}>
              <circle cx="200" cy="48" r="17" fill="#e53950" />
              <ellipse cx="193" cy="42" rx="5" ry="3" fill="#fff" opacity=".6" />
              <path d="M200,32 q10,-22 28,-26" stroke="#5b8a3c" strokeWidth="5" fill="none" strokeLinecap="round" />
            </motion.g>
          </motion.g>
          )}
        </motion.g>

        {SPARKLES.map((s, i) => (
          <motion.path
            key={i}
            d={STAR}
            transform={`translate(${s.x} ${s.y}) scale(${s.s})`}
            fill={i % 2 ? '#ffc83d' : '#ffffff'}
            animate={{ opacity: [0, 1, 0], scale: [0.4, 1.15, 0.4], rotate: [0, 45, 90] }}
            transition={{ duration: 2.6, repeat: Infinity, delay: s.d + 1.4, ease: 'easeInOut' }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center', pointerEvents: 'none' }}
          />
        ))}
      </svg>

      <div className="hero-caption">
        <span className="hero-hint" aria-hidden="true">👆 Tap a scoop to change its flavour</span>
        <span className="hero-combo">{topFirst.map(nameOf).join(' · ')}</span>
        <Link to={`/build?scoops=${picks.join(',')}`} className="hero-combo-link">Build this sundae →</Link>
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">{note}</p>
    </div>
  )
}
