/** A few scoops drifting slowly behind the home page's cone. Decoration only; they stand still with fewer animations. */
const COLOURS = ['#ffc83d', '#8e7cf0', '#7fdcb5', '#ff8fb1']

export default function FloatingScoops() {
  return (
    <div className="floaters" aria-hidden="true">
      {COLOURS.map((c) => (
        <svg key={c} viewBox="0 0 100 100" focusable="false">
          <circle cx="50" cy="44" r="38" fill={c} />
          <path d="M9 52 q4 22 15 9 q7 24 19 8 q9 22 19 0 q9 18 17 -4 q10 8 12 -13 Z" fill={c} />
          <ellipse cx="35" cy="26" rx="11" ry="6" fill="#fff" opacity=".5" transform="rotate(-30 35 26)" />
        </svg>
      ))}
    </div>
  )
}
