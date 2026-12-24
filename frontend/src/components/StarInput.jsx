import { useState } from 'react'
import { motion } from 'framer-motion'
import { FaStar, FaRegStar } from 'react-icons/fa'

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

/** Read-only row of stars. */
export function StarRow({ value }) {
  return (
    <span className="rating" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (n <= value ? <FaStar key={n} aria-hidden="true" /> : <FaRegStar key={n} aria-hidden="true" />))}
    </span>
  )
}

/** Accessible star picker: a radio group, so arrow keys and screen readers work natively. */
export default function StarInput({ value, onChange, error }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <fieldset className="star-input" aria-describedby={error ? 'rating-err' : undefined}>
      <legend className="form-label fw-semibold">Your rating</legend>
      <div className="d-flex align-items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={`star ${n <= shown ? 'lit' : ''}`} onMouseEnter={() => setHover(n)}>
            <input type="radio" name="rating" value={n} className="visually-hidden" checked={value === n} onChange={() => onChange(n)} />
            <span className="visually-hidden">{n} {n === 1 ? 'star' : 'stars'}, {LABELS[n]}</span>
            <motion.span aria-hidden="true" style={{ display: 'inline-flex' }} animate={{ scale: value === n ? [1, 1.45, 1] : 1 }} transition={{ duration: 0.35 }}>
              {n <= shown ? <FaStar /> : <FaRegStar />}
            </motion.span>
          </label>
        ))}
        <span className="small text-soft ms-2" aria-hidden="true">{LABELS[shown] || 'Tap a star'}</span>
      </div>
      {error && <span id="rating-err" className="invalid-msg" role="alert">{error}</span>}
    </fieldset>
  )
}
