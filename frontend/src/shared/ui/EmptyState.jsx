import { Link } from 'react-router-dom'
import Illustration, { hasArt } from './Illustrations'

/** `art`: cart | search | heart | notfound | chef | lock (SVG scene). Falls back to `emoji` if no art is given. */
export default function EmptyState({ art, emoji = '🍨', title, text, actionLabel, to, onAction, as: Heading = 'h2' }) {
  return (
    <div className="empty-state" role="status">
      {art && hasArt(art) ? <Illustration name={art} /> : <span className="big" aria-hidden="true">{emoji}</span>}
      <Heading className="h3">{title}</Heading>
      {text && <p className="text-soft">{text}</p>}
      {actionLabel && to && <Link to={to} className="btn btn-scoop">{actionLabel}</Link>}
      {actionLabel && onAction && <button type="button" className="btn btn-scoop" onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}
