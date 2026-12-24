import { useId } from 'react'
import { useSeason } from '../context/SeasonContext'
import { getSeason } from '../data/seasons'

/** Spinning circular-text sticker. Decorative. */
export default function RotatingBadge() {
  const id = useId()
  const { season } = useSeason()
  const xmas = season === 'christmas'
  const bd = getSeason(season).badge
  return (
    <div className="rot-badge" aria-hidden="true">
      <svg viewBox="0 -12 120 132" width="112" height="123" style={{ overflow: 'visible' }} focusable="false">
        <defs><path id={id} d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" /></defs>
        <circle cx="60" cy="60" r="58" fill={bd.bg} />
        <circle cx="60" cy="60" r="30" fill="#fff" opacity=".9" />
        <g className="rot-badge-text">
          <text fontSize="11.5" fontWeight="700" fill={bd.fg} letterSpacing="0" fontFamily="Fredoka, sans-serif">
            <textPath href={`#${id}`} textLength="270" lengthAdjust="spacing">{bd.text}</textPath>
          </text>
        </g>
        {xmas && <g><rect x="52" y="-4" width="16" height="9" rx="2" fill="#e8b84a" /><path d="M60 -4 v-4" stroke="#e8b84a" strokeWidth="2" /></g>}
        <text x="60" y="71" textAnchor="middle" fontSize="30">{bd.emoji}</text>
      </svg>
    </div>
  )
}
