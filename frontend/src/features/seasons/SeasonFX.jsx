import { useSeason } from '@/shared/context/SeasonContext'
import { useEffects } from '@/shared/context/EffectsContext'
import { getSeason } from '@/shared/data/seasons'

const PARTS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 5) % 96}%`, size: 16 + ((i * 7) % 4) * 6, dur: 14 + ((i * 5) % 9), delay: -((i * 3) % 14),
}))

/** Decorative floating particles for the seasonal themes. Off for Classic and for reduced motion. */
export default function SeasonFX() {
  const { season } = useSeason()
  const { reduceMotion } = useEffects()
  const set = getSeason(season)
  if (!set.items || reduceMotion) return null
  return (
    <div className={`season-fx ${set.dir}`} aria-hidden="true" key={season}>
      {PARTS.map((p, i) => (
        <span key={i} style={{ left: p.left, fontSize: p.size, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }}>
          {set.items[i % set.items.length]}
        </span>
      ))}
    </div>
  )
}
