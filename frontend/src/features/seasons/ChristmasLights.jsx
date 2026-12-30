import { useSeason } from '@/shared/context/SeasonContext'

const COLORS = ['#e63946', '#ffd166', '#2ec4b6', '#4cc9f0', '#ff8fb1', '#7bd88f']
const BULBS = 26

/** A string of twinkling bulbs along the top edge of the page (Christmas theme only). Decorative. */
export default function ChristmasLights() {
  const { season } = useSeason()
  if (season !== 'christmas') return null
  return (
    <div className="xmas-lights" aria-hidden="true">
      <svg className="xmas-wire" viewBox="0 0 1000 24" preserveAspectRatio="none"><path d="M0,3 Q20,16 40,3 T80,3 T120,3 T160,3 T200,3 T240,3 T280,3 T320,3 T360,3 T400,3 T440,3 T480,3 T520,3 T560,3 T600,3 T640,3 T680,3 T720,3 T760,3 T800,3 T840,3 T880,3 T920,3 T960,3 T1000,3" fill="none" stroke="#2f5d3a" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
      {Array.from({ length: BULBS }, (_, i) => (
        <span key={i} className="xmas-bulb" style={{ left: `${(i + 0.5) * (100 / BULBS)}%`, '--c': COLORS[i % COLORS.length], animationDelay: `${(i % 6) * 0.35}s`, top: i % 2 ? 9 : 5 }} />
      ))}
    </div>
  )
}
