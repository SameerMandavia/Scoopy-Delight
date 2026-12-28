import { useT } from '../context/LanguageContext'
import { useSeason } from '../context/SeasonContext'

const FLAKES = Array.from({ length: 12 }, (_, i) => ({ x: 22 + ((i * 29) % 56), d: -(i * 0.45), s: 1.6 + (i % 3) * 0.6 }))

/** Small melting-scoop spinner used while a page chunk loads (a snow globe in the Christmas theme). */
export default function ScoopLoader() {
  const { t } = useT()
  const label = t('load.any', 'Loading')
  const { season } = useSeason()
  if (season === 'holi') {
    return (
      <div className="scoop-loader" aria-hidden="true">
        <svg viewBox="0 0 120 116" width="104" height="100">
          {[['#e64c9a', 24, 30], ['#ffd43b', 96, 26], ['#3fc380', 18, 70], ['#8a4fe0', 102, 66], ['#ff7a1a', 60, 8], ['#2f9cc4', 60, 100]].map(([c, x, y], i) => (
            <circle key={i} className="holi-puff" cx={x} cy={y} r="9" fill={c} style={{ animationDelay: -i * 0.28 + 's' }} />
          ))}
          <path d="M44 62 L76 62 L60 104 Z" fill="#e8a24a" stroke="#c9803a" strokeWidth="2" strokeLinejoin="round" />
          <circle className="holi-scoop" cx="60" cy="50" r="20" fill="#e64c9a" />
          <ellipse cx="53" cy="43" rx="6" ry="4" fill="#fff" opacity=".4" />
        </svg>
        <span className="scoop-loader-text">{label}…</span>
      </div>
    )
  }
  if (season === 'navratri') {
    return (
      <div className="scoop-loader" aria-hidden="true">
        <svg viewBox="0 0 120 116" width="104" height="100">
          <g className="nav-ring">
            {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <circle key={i} cx={60 + Math.cos(a) * 46} cy={52 + Math.sin(a) * 46} r="4.5" fill={['#c2185b', '#f7a21b', '#ffcf33', '#b83280', '#f0568c'][i % 5]} /> })}
          </g>
          <path d="M36 66 Q60 100 84 66 Z" fill="#c2185b" stroke="#8a1c5c" strokeWidth="2" strokeLinejoin="round" />
          <path d="M60 28 Q48 46 60 62 Q72 46 60 28 Z" className="nav-flame" fill="#ffb703" />
          <path d="M60 40 Q54 50 60 58 Q66 50 60 40 Z" fill="#ff7a1a" />
        </svg>
        <span className="scoop-loader-text">{label}…</span>
      </div>
    )
  }
  if (season === 'rainy') {
    return (
      <div className="scoop-loader" aria-hidden="true">
        <svg viewBox="0 0 100 116" width="92" height="106">
          <path d="M30 40 a14 14 0 0 1 4 -27 a18 18 0 0 1 34 -2 a15 15 0 0 1 4 29 Z" fill="#b9cdda" />
          <path d="M30 40 a14 14 0 0 1 4 -27 a18 18 0 0 1 34 -2 a15 15 0 0 1 4 29 Z" fill="none" stroke="#8aa5b8" strokeWidth="2" />
          {[34, 46, 58, 70].map((x, i) => <path key={x} className="rl-drop" d={`M${x} 46 v8`} stroke="#3f9bbd" strokeWidth="3" strokeLinecap="round" style={{ animationDelay: -i * 0.3 + 's' }} />)}
          <path d="M34 66 L66 66 L50 104 Z" fill="#e8a24a" stroke="#c9803a" strokeWidth="2" strokeLinejoin="round" />
          <circle className="sg-scoop" cx="50" cy="60" r="16" fill="#ff8fb1" />
        </svg>
        <span className="scoop-loader-text">{label}…</span>
      </div>
    )
  }
  if (season === 'christmas') {
    return (
      <div className="scoop-loader" aria-hidden="true">
        <svg viewBox="0 0 100 116" width="92" height="106">
          <defs><clipPath id="sg-clip"><circle cx="50" cy="48" r="40" /></clipPath></defs>
          <circle cx="50" cy="48" r="40" fill="#dff1ff" opacity=".85" />
          <g clipPath="url(#sg-clip)">
            <path d="M38 62 L62 62 L50 90 Z" fill="#e8a24a" />
            <circle className="sg-scoop" cx="50" cy="52" r="14" fill="#ff8fb1" />
            <path d="M40 46 Q42 34 52 33 Q60 33 62 46 Z" fill="#c8283c" /><circle cx="61" cy="36" r="3.5" fill="#fff" />
            <path d="M0 82 Q50 66 100 82 V100 H0 Z" fill="#fff" />
            {FLAKES.map((f, i) => <circle key={i} className="sg-flake" cx={f.x} cy="14" r={f.s} fill="#fff" style={{ animationDelay: f.d + 's' }} />)}
          </g>
          <circle cx="50" cy="48" r="40" fill="none" stroke="#9cc4e4" strokeWidth="3" />
          <ellipse cx="34" cy="28" rx="7" ry="4" fill="#fff" opacity=".6" transform="rotate(-35 34 28)" />
          <rect x="24" y="86" width="52" height="22" rx="6" fill="#c8283c" /><rect x="24" y="86" width="52" height="5" rx="2.5" fill="#fff" opacity=".85" />
        </svg>
        <span className="scoop-loader-text">{label}…</span>
      </div>
    )
  }
  return (
      <div className="scoop-loader" aria-hidden="true">
        <svg viewBox="0 0 80 110" width="64" height="88">
          <path d="M20 55 L60 55 L40 100 Z" fill="#e8a24a" stroke="#c9803a" strokeWidth="2.5" strokeLinejoin="round" />
          <g className="sl-scoop">
            <circle cx="40" cy="40" r="24" fill="#ff8fb1" />
            <path className="sl-drip" d="M26 56 q2 14 6 0 z" fill="#ff8fb1" />
            <path className="sl-drip d2" d="M46 58 q3 12 7 0 z" fill="#ff8fb1" />
            <ellipse cx="31" cy="32" rx="6" ry="4" fill="#fff" opacity=".4" />
          </g>
        </svg>
        <span className="scoop-loader-text">{label}…</span>
      </div>
  )
}
