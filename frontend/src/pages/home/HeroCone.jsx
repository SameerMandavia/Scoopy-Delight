import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useAnimationControls } from 'framer-motion'
import { FLAVOURS, getFlavour } from '@/shared/data/flavours'
import { useSeason } from '@/shared/context/SeasonContext'
import { useSound } from '@/shared/context/SoundContext'
import { useT } from '@/shared/context/LanguageContext'
import { useEffects } from '@/shared/context/EffectsContext'
import ConeTop, { hasTop } from './ConeTop'
import useCone3D from '@/features/sundae/useCone3D'

const POSITIONS = ['bottom', 'middle', 'top']
const CENTRES = [300, 215, 130] // bottom -> top
const RADII = [80, 80, 74]
const START = ['mint-chip', 'strawberry-swirl', 'vanilla-bean'] // bottom -> top, matches the original illustration
const flavourIdx = (id) => FLAVOURS.findIndex((f) => f.id === id)

const box = { transformBox: 'fill-box', transformOrigin: 'center bottom' }

function Scoop({ i, color, onPick, controls }) {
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
        onClick={() => onPick(i)}
      >
        <motion.circle cx="200" cy={cy} r={RADII[i]} initial={{ fill: color }} animate={{ fill: color }} transition={{ duration: 0.35 }} />
        <ellipse cx="160" cy={cy - 30} rx="17" ry="9" fill="#fff" opacity=".5" transform={`rotate(-30 160 ${cy - 30})`} />
        {/* scalloped bottom edge */}
        <motion.path d={`M120,${cy + 28} q16,26 32,4 q16,26 32,2 q16,26 32,0 q16,24 32,-2 q16,24 32,-4`} initial={{ fill: color }} animate={{ fill: color }} transition={{ duration: 0.35 }} />
      </motion.g>
    </motion.g>
  )
}

/** The home page's one showpiece: scoops drop in once on load, then each can be swapped for another flavour. A cone in real 3D takes over when the device can show it. */
export default function HeroCone() {
  const [picks, setPicks] = useState(() => START.map((id, i) => (getFlavour(id).hidden ? FLAVOURS[i]?.id ?? id : id)))
  const [note, setNote] = useState('')
  const { t, tr } = useT()
  const { season } = useSeason()
  const { play } = useSound()
  const { reduceMotion } = useEffects()
  const c0 = useAnimationControls()
  const c1 = useAnimationControls()
  const c2 = useAnimationControls()
  const controls = [c0, c1, c2]

  const colorOf = (id) => getFlavour(id).color
  const nameOf = (id) => tr(getFlavour(id).name)
  const placeOf = (i) => t(`cone.${POSITIONS[i]}`, POSITIONS[i])

  const pick = (i) => {
    const next = FLAVOURS[(flavourIdx(picks[i]) + 1) % FLAVOURS.length]
    if (!next) return
    setPicks((p) => p.map((id, j) => (j === i ? next.id : id)))
    setNote(t('cone.now', '{place} scoop is now {name}', { place: placeOf(i), name: tr(next.name) }))
    play('pop')
    bounce(i)
    controls[i].start({ scaleY: [1, 0.8, 1.1, 0.97, 1], scaleX: [1, 1.12, 0.94, 1.02, 1], transition: { duration: 0.5 } })
  }

  const { box: box3D, on: is3D, bounce } = useCone3D({ enabled: !reduceMotion, season, colors: picks.map(colorOf), centres: CENTRES, radii: RADII, onPick: pick })

  const topColor = colorOf(picks[2])

  return (
    <div className="hero-cone-wrap">
      {/* the drawing is for eyes and fingers; keyboards and screen readers use the list beside it */}
      <svg viewBox="100 0 200 552" className={`hero-cone ${is3D ? 'is-away' : ''}`} aria-hidden="true" focusable="false">
        <g>
          <motion.g initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
            <polygon points="125,340 275,340 200,548" fill="#e4a95a" />
            <path d="M143,372 L257,372 M158,414 L242,414 M174,456 L226,456 M125,340 L200,528 M275,340 L200,528 M200,340 L200,548" stroke="#c88838" strokeWidth="5" fill="none" opacity=".55" />
          </motion.g>

          {picks.map((id, i) => (
            <Scoop key={i} i={i} color={colorOf(id)} onPick={pick} controls={controls[i]} />
          ))}

          {/* melting drips from the top scoop, same colour as it */}
          {[[162, 34], [232, 24]].map(([x, h], i) => (
            <motion.rect
              key={x}
              x={x} width="15" rx="7.5" y="196" height={h}
              initial={{ fill: topColor, scaleY: 0 }}
              animate={{ fill: topColor, scaleY: 1 }}
              transition={{ fill: { duration: 0.35 }, scaleY: { duration: 1.2, delay: 1.2 + i * 0.3 } }}
              style={{ transformBox: 'fill-box', transformOrigin: 'top', pointerEvents: 'none' }}
            />
          ))}

          {/* cherry lands last (or something for the season) */}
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
          <motion.g key={season} initial={{ y: -320, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 9, delay: 1.05 }} style={{ pointerEvents: 'none' }}>
            {hasTop(season) ? <ConeTop season={season} /> : <g>
              <circle cx="200" cy="48" r="17" fill="#e53950" />
              <ellipse cx="193" cy="42" rx="5" ry="3" fill="#fff" opacity=".6" />
              <path d="M200,32 q10,-22 28,-26" stroke="#5b8a3c" strokeWidth="5" fill="none" strokeLinecap="round" />
            </g>}
          </motion.g>
          )}
        </g>
      </svg>
      <div ref={box3D} className={`cone-3d ${is3D ? 'is-on' : ''}`} aria-hidden="true" />

      <ul className="cone-list list-unstyled mb-0" aria-label={t('hero.cone', 'Your cone: press a flavour to change it')}>
        {[2, 1, 0].map((i) => (
          <li key={i} style={{ top: `${(CENTRES[i] / 552) * 100}%` }}>
            <button type="button" className="cone-pick" onClick={() => pick(i)}>
              <span className="visually-hidden">{t('cone.change', 'Change {place} scoop: ', { place: placeOf(i) })}</span>{nameOf(picks[i])}
            </button>
          </li>
        ))}
        <li className="cone-go">
          <span>{is3D ? t('hero.turn', 'Drag to turn, tap to swap.') : t('hero.tap', 'Tap a flavour to swap it.')}</span>
          <Link to={`/build?scoops=${picks.join(',')}`}>{t('hero.buildThis', 'Build this sundae')}</Link>
        </li>
      </ul>
      <p className="visually-hidden" role="status" aria-live="polite">{note}</p>
    </div>
  )
}
