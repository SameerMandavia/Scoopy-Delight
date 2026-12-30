import { useState } from 'react'
import { motion } from 'framer-motion'
import { FaStar, FaRegStar } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

/** Read-only row of stars. */
export function StarRow({ value }) {
  const { t } = useT()
  return (
    <span className="rating" role="img" aria-label={t('star.of', '{n} out of 5 stars', { n: value })}>
      {[1, 2, 3, 4, 5].map((n) => (n <= value ? <FaStar key={n} aria-hidden="true" /> : <FaRegStar key={n} aria-hidden="true" />))}
    </span>
  )
}

/** Accessible star picker: a radio group, so arrow keys and screen readers work natively. */
export default function StarInput({ value, onChange, error }) {
  const [hover, setHover] = useState(0)
  const { t, tr } = useT()
  const word = (n) => t(`star.${n}`, LABELS[n])
  const shown = hover || value
  return (
    <fieldset className="star-input" aria-describedby={error ? 'rating-err' : undefined}>
      <legend className="form-label fw-semibold">{t('star.yours', 'Your rating')}</legend>
      <div className="d-flex align-items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={`star ${n <= shown ? 'lit' : ''}`} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(n)}>
            <input type="radio" name="rating" value={n} className="visually-hidden" checked={value === n} onChange={() => onChange(n)} />
            <span className="visually-hidden">{t('star.n', n === 1 ? '{n} star' : '{n} stars', { n })}, {word(n)}</span>
            {/* No pointer events: the icon is swapped on hover, and a swap in the middle of a tap would lose the tap. */}
            <motion.span aria-hidden="true" style={{ display: 'inline-flex', pointerEvents: 'none' }} animate={{ scale: value === n ? [1, 1.45, 1] : 1 }} transition={{ duration: 0.35 }}>
              {n <= shown ? <FaStar /> : <FaRegStar />}
            </motion.span>
          </label>
        ))}
        <span className="small text-soft ms-2" aria-hidden="true">{shown ? word(shown) : t('star.tap', 'Tap a star')}</span>
      </div>
      {error && <span id="rating-err" className="invalid-msg" role="alert">{tr(error)}</span>}
    </fieldset>
  )
}
