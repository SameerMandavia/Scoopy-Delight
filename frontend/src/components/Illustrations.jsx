import { useT } from '../context/LanguageContext'

/** Small brand illustrations for empty and error states. Decorative (aria-hidden); colours follow the theme tokens. */
function Art({ label, children }) {
  const { tr } = useT()
  return <svg className="art" viewBox="0 0 200 160" width="200" height="160" role="img" aria-label={tr(label)} focusable="false">{children}</svg>
}
const wrap = (children, label) => <Art label={label}>{children}</Art>
const Cone = ({ x = 100, y = 70, rot = 0, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
    <path d="M-22 0 L22 0 L0 62 Z" fill="#e8a24a" stroke="#c9803a" strokeWidth="3" strokeLinejoin="round" />
    <path d="M-12 14 L12 14 M-6 30 L6 30" stroke="#c9803a" strokeWidth="2" opacity=".6" />
  </g>
)
const Scoop = ({ x, y, r = 26, fill = 'var(--sd-pink)' }) => (
  <g><circle cx={x} cy={y} r={r} fill={fill} /><ellipse cx={x - r * 0.35} cy={y - r * 0.35} rx={r * 0.28} ry={r * 0.16} fill="#fff" opacity=".4" /></g>
)
const Sparkle = ({ x, y, s = 1 }) => <path className="art-spark" transform={`translate(${x} ${y}) scale(${s})`} d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="var(--sd-mango)" />

const ART = {
  cart: () => wrap(<>
    <ellipse cx="100" cy="146" rx="62" ry="7" fill="var(--sd-border)" />
    <Cone x={100} y={66} /><Scoop x={100} y={56} />
    <path d="M52 92 L148 92 L136 140 L64 140 Z" fill="var(--sd-purple-soft)" stroke="var(--sd-purple)" strokeWidth="3" strokeLinejoin="round" />
    <path d="M70 100 L74 134 M100 100 V134 M130 100 L126 134" stroke="var(--sd-purple)" strokeWidth="2" opacity=".6" />
    <path d="M40 78 H54 L60 92" stroke="var(--sd-purple)" strokeWidth="4" strokeLinecap="round" fill="none" />
    <Sparkle x={42} y={40} /><Sparkle x={162} y={52} s={0.8} />
  </>, 'An empty basket with a single scoop'),
  search: () => wrap(<>
    <ellipse cx="100" cy="146" rx="60" ry="7" fill="var(--sd-border)" />
    <Cone x={78} y={78} /><Scoop x={78} y={66} fill="var(--sd-mint)" />
    <circle cx="124" cy="62" r="30" fill="var(--sd-surface)" fillOpacity=".7" stroke="var(--sd-purple-deep)" strokeWidth="6" />
    <path d="M146 84 L172 112" stroke="var(--sd-purple-deep)" strokeWidth="9" strokeLinecap="round" />
    <path d="M114 56 q2 -10 12 -8 q9 3 3 11 q-5 4 -5 10 M124 76 v1" stroke="var(--sd-accent)" strokeWidth="5" strokeLinecap="round" fill="none" />
    <Sparkle x={36} y={44} />
  </>, 'A magnifying glass over a scoop, nothing found'),
  heart: () => wrap(<>
    <ellipse cx="100" cy="146" rx="58" ry="7" fill="var(--sd-border)" />
    <Cone x={100} y={80} /><Scoop x={100} y={68} fill="var(--sd-pink)" />
    <path className="art-beat" d="M100 52 C92 40 76 46 82 58 C85 64 100 72 100 72 C100 72 115 64 118 58 C124 46 108 40 100 52 Z" fill="#fff" opacity=".9" />
    <Sparkle x={52} y={50} /><Sparkle x={150} y={44} s={0.8} /><Sparkle x={158} y={96} s={0.6} />
  </>, 'A scoop with a heart'),
  notfound: () => wrap(<>
    <ellipse cx="108" cy="140" rx="64" ry="10" fill="var(--sd-pink)" opacity=".55" />
    <ellipse cx="108" cy="140" rx="40" ry="6" fill="var(--sd-pink)" />
    <Cone x={64} y={92} rot={-55} scale={0.9} />
    <Scoop x={116} y={122} r={24} />
    <path d="M100 138 q4 14 9 0 M122 140 q3 10 8 0" fill="var(--sd-pink)" />
    <text x="100" y="52" textAnchor="middle" fontFamily="Poppins, sans-serif" fontSize="46" fontWeight="600" fill="var(--sd-purple-deep)">404</text>
    <Sparkle x={36} y={36} /><Sparkle x={168} y={34} s={0.8} />
  </>, 'A dropped, melting scoop next to the number 404'),
  notfoundxmas: () => wrap(<>
    <ellipse cx="108" cy="142" rx="70" ry="10" fill="#fff" stroke="#d9e6f2" />
    <Cone x={64} y={92} rot={-55} scale={0.9} />
    <Scoop x={116} y={120} r={24} />
    <path d="M94 112 Q98 78 124 76 Q140 78 142 112 Z" fill="#c8283c" /><rect x="90" y="108" width="56" height="10" rx="5" fill="#fff" stroke="#e8e0f0" /><circle cx="136" cy="82" r="7" fill="#fff" stroke="#e8e0f0" />
    <text x="100" y="52" textAnchor="middle" fontFamily="Poppins, sans-serif" fontSize="46" fontWeight="600" fill="#1f6b4a">404</text>
    <Sparkle x={36} y={36} /><Sparkle x={168} y={34} s={0.8} />
    <circle cx="40" cy="70" r="3" fill="#fff" stroke="#bcd" /><circle cx="170" cy="76" r="3" fill="#fff" stroke="#bcd" /><circle cx="24" cy="110" r="2.5" fill="#fff" stroke="#bcd" />
  </>, 'A scoop in a Santa hat next to the number 404'),
  notfoundrainy: () => wrap(<>
    <ellipse cx="108" cy="142" rx="66" ry="9" fill="#9fd0e6" opacity=".7" />
    <ellipse cx="108" cy="142" rx="38" ry="5" fill="#7fbcd8" />
    <Cone x={64} y={92} rot={-55} scale={0.9} />
    <Scoop x={116} y={122} r={24} />
    <path d="M116 68 V104" stroke="#6b5a7a" strokeWidth="3" strokeLinecap="round" />
    <path d="M80 92 Q84 60 116 58 Q148 60 152 92 Q142 84 134 92 Q125 84 116 92 Q107 84 98 92 Q90 84 80 92 Z" fill="#2f9cc4" />
    <text x="100" y="40" textAnchor="middle" fontFamily="Poppins, sans-serif" fontSize="40" fontWeight="600" fill="#2d4f7c">404</text>
    <path d="M44 50 l-3 9 M60 38 l-3 9 M156 50 l-3 9 M176 64 l-3 9 M30 90 l-3 9" stroke="#3f9bbd" strokeWidth="2.5" strokeLinecap="round" />
  </>, 'A scoop under an umbrella in the rain next to the number 404'),
  chef: () => wrap(<>
    <ellipse cx="100" cy="146" rx="52" ry="7" fill="var(--sd-border)" />
    <Cone x={100} y={80} /><Scoop x={100} y={80} r={30} />
    <g fill="#fff" stroke="var(--sd-border)" strokeWidth="2"><circle cx="86" cy="42" r="12" /><circle cx="100" cy="34" r="14" /><circle cx="114" cy="42" r="12" /><rect x="80" y="44" width="40" height="14" rx="4" /></g>
    <circle cx="90" cy="82" r="3.5" fill="#3a2a4d" /><circle cx="110" cy="82" r="3.5" fill="#3a2a4d" />
    <path d="M92 92 q8 7 16 0" stroke="#8c1d46" strokeWidth="3" strokeLinecap="round" fill="none" />
  </>, 'A friendly chef scoop'),
  lock: () => wrap(<>
    <ellipse cx="100" cy="146" rx="52" ry="7" fill="var(--sd-border)" />
    <path d="M72 82 V62 a28 28 0 0 1 56 0 V82" stroke="var(--sd-purple-deep)" strokeWidth="9" fill="none" strokeLinecap="round" />
    <rect x="58" y="80" width="84" height="62" rx="14" fill="var(--sd-purple-deep)" />
    <circle cx="100" cy="106" r="9" fill="var(--sd-mango)" /><rect x="97" y="110" width="6" height="16" rx="3" fill="var(--sd-mango)" />
    <Sparkle x={44} y={46} /><Sparkle x={160} y={50} s={0.8} />
  </>, 'A padlock'),
}

export default function Illustration({ name, className = '' }) {
  const draw = ART[name]
  return draw ? <div className={`art-wrap ${className}`}>{draw()}</div> : null
}
// eslint-disable-next-line react-refresh/only-export-components
export const hasArt = (name) => !!ART[name]
