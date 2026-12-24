import { FLAVOURS } from '../data/flavours'

const EMOJI = ['🍦', '🍨', '🍧', '🍓', '🥭', '🍫']

/** Endlessly scrolling flavour strip. Decorative, so hidden from screen readers; pauses on hover. */
export default function Ticker() {
  const items = FLAVOURS.map((f, i) => `${EMOJI[i % EMOJI.length]} ${f.name}`)
  return (
    <div className="ticker-wrap" aria-hidden="true">
      <div className="ticker">
        <div className="ticker-track">
          {[...items, ...items].map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>
    </div>
  )
}
