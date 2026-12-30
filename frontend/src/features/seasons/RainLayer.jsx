import { useSeason } from '@/shared/context/SeasonContext'
import { useEffects } from '@/shared/context/EffectsContext'

const DROPS = Array.from({ length: 40 }, (_, i) => ({
  left: `${(i * 53 + 7) % 104}%`, dur: 0.9 + ((i * 7) % 8) * 0.12, delay: -((i * 11) % 20) * 0.1, h: 36 + ((i * 13) % 5) * 10, o: 0.35 + ((i * 3) % 5) * 0.12,
}))

const GLASS = Array.from({ length: 12 }, (_, i) => ({ l: i % 2 ? `${1 + ((i * 5) % 5)}%` : `${94 + ((i * 3) % 5)}%`, t: `${(i * 17) % 80 + 8}%`, s: 8 + ((i * 5) % 3) * 3, d: -((i * 7) % 9) }))

/** Falling rain streaks, a soft lightning flash and drops sliding down the "glass" edges for the Rainy theme. Decorative, off for reduced motion. */
export default function RainLayer() {
  const { season } = useSeason()
  const { reduceMotion } = useEffects()
  if (season !== 'rainy' || reduceMotion) return null
  return (
    <div className="rain-layer" aria-hidden="true">
      <div className="rain-flash" />
      {GLASS.map((g, i) => <b key={i} className="rain-glass" style={{ left: g.l, top: g.t, width: g.s, height: g.s * 1.3, animationDelay: g.d + 's' }} />)}
      {DROPS.map((d, i) => <i key={i} style={{ left: d.left, height: d.h, opacity: d.o, animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s` }} />)}
    </div>
  )
}
