import { useSeason } from '@/shared/context/SeasonContext'

/** Pink "icing" band with melting drips that stretch and release droplets. Decorative. */
const DRIPS = Array.from({ length: 15 }, (_, i) => ({
  x: 40 + i * 96 + ((i * 37) % 30),
  w: 20 + ((i * 11) % 14),
  len: 32 + ((i * 53) % 46),
  delay: -((i * 7) % 6) * 0.6,
  dur: 3.6 + ((i * 5) % 4) * 0.5,
  drop: i % 3 === 0,
}))

export default function DripDivider({ fill = 'var(--sd-pink)', still = false }) {
  const { season } = useSeason()
  if (season === 'rainy') {
    return (
      <div className="drip-divider rain-divider" aria-hidden="true">
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none" focusable="false">
          {Array.from({ length: 36 }, (_, i) => <circle key={i} cx={i * 40 + 20} cy={10 + (i % 2) * 5} r={24 + (i % 3) * 3} fill={i % 2 ? '#b9cdda' : '#c9d9e4'} />)}
          <rect x="0" y="-2" width="1440" height="14" fill="#c9d9e4" />
          {Array.from({ length: 24 }, (_, i) => <path key={i} className="rl-drop" d={`M${i * 60 + 30} 44 v12`} stroke="#3f9bbd" strokeWidth="3" strokeLinecap="round" style={{ animationDelay: -((i * 7) % 10) * 0.09 + 's' }} />)}
        </svg>
      </div>
    )
  }
  if (season === 'christmas') {
    return (
      <div className="drip-divider candy-divider" aria-hidden="true">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" focusable="false">
          <defs>
            <pattern id="candy" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <rect width="40" height="40" fill="#fff" /><rect width="20" height="40" fill="#c8283c" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="1440" height="22" fill="url(#candy)" />
          <rect x="0" y="0" width="1440" height="6" fill="#fff" opacity=".3" />
          <path d="M0 22 H1440" stroke="#a51d2f" strokeWidth="2" />
        </svg>
      </div>
    )
  }
  return (
    <div className={`drip-divider ${still ? 'is-still' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 1440 120" preserveAspectRatio="xMidYMin slice" focusable="false">
        <rect x="0" y="-2" width="1440" height="30" fill={fill} />
        {DRIPS.map((d, i) => (
          <g key={i}>
            <g className="drip" style={{ animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }}>
              <rect x={d.x} y="20" width={d.w} height={d.len} rx={d.w / 2} fill={fill} />
              <ellipse cx={d.x + d.w * 0.3} cy="30" rx="3" ry="8" fill="#fff" opacity=".35" />
            </g>
            {!still && d.drop && <circle className="drop" cx={d.x + d.w / 2} cy={20 + d.len + 6} r="5" fill={fill} style={{ animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />}
          </g>
        ))}
      </svg>
    </div>
  )
}
