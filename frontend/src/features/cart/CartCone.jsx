import { AnimatePresence, motion } from 'framer-motion'

// scoops stack up as the cart grows: 1-3 items -> 1 scoop, 4-6 -> 2, 7+ -> 3, 10+ -> cherry on top
const SCOOPS = [
  { cy: 16, r: 5.6, fill: '#ff8fb1' },
  { cy: 11.2, r: 5.1, fill: '#7fdcb5' },
  { cy: 7, r: 4.6, fill: '#fff3d6' },
]
export const scoopLevel = (n) => (n <= 0 ? 0 : n <= 3 ? 1 : n <= 6 ? 2 : 3)

const pop = { type: 'spring', stiffness: 420, damping: 15 }
const origin = { transformBox: 'fill-box', transformOrigin: 'center' }

/** Cart icon: a waffle cone that fills with scoops as items are added. */
export default function CartCone({ count }) {
  const level = scoopLevel(count)
  return (
    <svg className="cart-cone" viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false">
      {level === 0 && <circle cx="16" cy="16" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.4 2.2" opacity=".55" />}
      <polygon points="9.5,19 22.5,19 16,31" fill="#e4a95a" stroke="#c88838" strokeWidth="1" strokeLinejoin="round" />
      <path d="M12,22.5 L20,22.5 M14,26 L18,26" stroke="#c88838" strokeWidth="1" opacity=".7" />
      <AnimatePresence>
        {SCOOPS.slice(0, level).map((s, i) => (
          <motion.g key={i} style={origin} initial={{ scale: 0, y: -6 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0, y: -4, transition: { duration: 0.15 } }} transition={pop}>
            <circle cx="16" cy={s.cy} r={s.r} fill={s.fill} stroke="#00000022" strokeWidth=".6" />
            <ellipse cx={16 - s.r * 0.35} cy={s.cy - s.r * 0.4} rx={s.r * 0.22} ry={s.r * 0.12} fill="#fff" opacity=".6" />
          </motion.g>
        ))}
        {count >= 10 && (
          <motion.circle key="cherry" cx="16" cy="2.8" r="2.2" fill="#e53950" style={origin} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={pop} />
        )}
      </AnimatePresence>
    </svg>
  )
}
