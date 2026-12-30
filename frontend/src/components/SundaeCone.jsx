import { motion } from 'framer-motion'
import { useT } from '@/shared/context/LanguageContext'
import { useEffects } from '@/shared/context/EffectsContext'
import useCone3D from '../hooks/useCone3D'

const SPRINKLE_COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0', '#ffffff']
const SPOTS = [[-40, -40], [-10, -62], [25, -50], [48, -22], [-55, -10], [5, -28], [35, -2], [-25, -14]]

// the 3D cone: bottom scoop first, with room above for whipped cream and a cherry
const CENTRES = [300, 217, 134]
const ROOM = 196
const RADIUS = 79

/** The flat drawing. `wrapped`: with the paper sleeve for the road (a cup gets its spoon). */
function SundaePreview({ colors, toppings, wrapped, cup }) {
  const { t: text } = useT()
  const n = colors.length
  const centres = colors.map((_, i) => 310 - i * 78)
  const topY = centres[n - 1]
  const has = (t) => n > 0 && toppings.includes(t)
  return (
    <svg viewBox="0 0 400 560" className="sundae-svg" role="img" aria-label={text('bs.preview', 'Preview of a {n}-scoop sundae', { n })}>
      {cup ? wrapped && <g transform="rotate(28 268 300)"><rect x="262" y="190" width="12" height="150" rx="6" fill="#d9a566" /><ellipse cx="268" cy="188" rx="15" ry="22" fill="#d9a566" /></g> : <>
      <polygon points="130,330 270,330 200,545" fill="#e4a95a" />
      <path d="M145,362 L255,362 M162,405 L238,405 M178,448 L222,448 M130,330 L200,530 M270,330 L200,530" stroke="#c88838" strokeWidth="5" fill="none" opacity=".55" />
      {wrapped && <><polygon points="145,372 255,372 200,549" fill="#cc3266" /><path d="M157,410 L235,436 M176,472 L219,487" stroke="#fff" strokeWidth="9" /></>}
      </>}
      {colors.map((c, i) => (
        <motion.g
          key={`${i}-${c}`}
          initial={{ scale: 0.4, y: -30, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 14 }}
          style={{ transformOrigin: `200px ${centres[i]}px` }}
        >
          <circle cx="200" cy={centres[i]} r="80" fill={c} />
          <ellipse cx="165" cy={centres[i] - 28} rx="16" ry="9" fill="#fff" opacity=".45" transform={`rotate(-30 165 ${centres[i] - 28})`} />
        </motion.g>
      ))}
      {cup && <g><polygon points="112,312 288,312 264,476 136,476" fill="#fff6ee" /><path d="M136,312 L156,476 H176 L166,312Z M196,312 L194,476 H214 L226,312Z M256,312 L234,476 H254 L286,312Z" fill="#cc3266" /><rect x="105" y="303" width="190" height="15" rx="7.5" fill="#fff" stroke="#e6d3c4" strokeWidth="2" /></g>}
      <g>
        {has('caramel') && <path d={`M135,${topY - 20} q16,34 32,0 q16,40 32,0 q16,40 32,0 q16,34 32,0`} fill="none" stroke="#c9803a" strokeWidth="9" strokeLinecap="round" />}
        {has('sprinkles') && SPOTS.map(([x, y], i) => <rect key={i} x={200 + x} y={topY + y} width="16" height="5" rx="2.5" fill={SPRINKLE_COLORS[i % 5]} transform={`rotate(${i * 40} ${200 + x} ${topY + y})`} />)}
        {has('choco-chips') && SPOTS.slice(0, 6).map(([x, y], i) => <ellipse key={i} cx={200 + x + 4} cy={topY + y + 10} rx="8" ry="5" fill="#4a2c1e" />)}
        {has('nuts') && SPOTS.slice(2, 8).map(([x, y], i) => <polygon key={i} points={`${200 + x},${topY + y + 4} ${200 + x + 9},${topY + y} ${200 + x + 7},${topY + y + 9}`} fill="#d9a066" />)}
        {has('cream') && <path d={`M158,${topY - 66} q42,-50 84,0 q-6,26 -42,22 q-36,4 -42,-22z`} fill="#fff" stroke="#f0e6f5" strokeWidth="2" />}
        {has('cherry') && <><circle cx="200" cy={topY - (has('cream') ? 96 : 76)} r="15" fill="#e53950" /><path d={`M200,${topY - (has('cream') ? 111 : 91)} q8,-22 24,-24`} stroke="#5b8a3c" strokeWidth="4" fill="none" /></>}
      </g>
    </svg>
  )
}

/**
 * One sundae: a flat picture first, the same thing in 3D as soon as the device can show it. Put it in a box with `position: relative`.
 * `colors`: one per scoop, bottom first. `scoops`: the most it can have. `children`: another flat picture instead of the drawing.
 * `onPick(i)`: a scoop was tapped (without it the scoop just bounces). `vessel`: 'cone' or 'cup'. `wrapped` and `party` are for the order page.
 */
export default function SundaeCone({ colors, scoops = 3, toppings, onPick, hint, wrapped, party, vessel = 'cone', children }) {
  const { reduceMotion } = useEffects()
  const { box, on, bounce } = useCone3D({
    enabled: !reduceMotion, wait: 600, colors, toppings, wrapped, party, vessel,
    centres: CENTRES.slice(0, scoops), radii: Array(scoops).fill(RADIUS), frame: { width: 330, top: CENTRES[scoops - 1] - ROOM, bottom: 556 },
    onPick: (i) => (onPick ? onPick(i) : bounce(i)),
  })
  return (
    <>
      <div className={`sundae-flat ${on ? 'is-away' : ''}`}>{children ?? <SundaePreview colors={colors} toppings={toppings} wrapped={wrapped} cup={vessel === 'cup'} />}</div>
      <div ref={box} className={`cone-3d ${on ? 'is-on' : ''}`} aria-hidden="true" />
      {on && hint && <p className="stage-hint" aria-hidden="true">{hint}</p>}
    </>
  )
}
