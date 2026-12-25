import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Row, Col } from 'react-bootstrap'
import { FaTrash } from 'react-icons/fa'
import StarInput, { StarRow } from './StarInput'
import SectionTitle from './SectionTitle'
import { useReviews } from '../context/ReviewsContext'
import { useAuth } from '../context/AuthContext'
import { useCatalog } from '../context/CatalogContext'
import useApi from '../hooks/useApi'
import { deleteReview, postReview, reviewsPath } from '../utils/reviews'
import { useToast } from '../context/ToastContext'
import { useSound } from '../context/SoundContext'
import { getSampleReviews } from '../data/sampleReviews'

const validate = (v) => {
  const e = {}
  if (!v.rating) e.rating = 'Please choose a star rating.'
  if (!v.text.trim()) e.text = 'Please write a few words about this flavour.'
  else if (v.text.trim().length < 10) e.text = 'Review must be at least 10 characters.'
  else if (v.text.length > 400) e.text = 'Review must be 400 characters or fewer.'
  return e
}

export default function ReviewsSection({ flavour }) {
  const { ratingOf } = useReviews()
  const { user, isAdmin } = useAuth()
  const { refresh } = useCatalog() // a new review moves the flavour's rating
  const { pathname } = useLocation()
  const { data, error, reload } = useApi(`${reviewsPath(flavour.id)}?size=50`)
  useEffect(() => { reload() }, [user?.id, reload]) // "Your review" depends on who is logged in
  const [busy, setBusy] = useState(false)
  const { show } = useToast()
  const { play } = useSound()
  const [v, setV] = useState({ rating: 0, text: '' })
  const [errors, setErrors] = useState({})

  const written = data?.items ?? []
  const reviewed = written.some((r) => r.mine)
  const all = [...written, ...getSampleReviews(flavour)]
  const { value: avg, count } = ratingOf(flavour)

  const set = (k, val) => {
    setV((s) => ({ ...s, [k]: val }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(v)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) {
      const form = e.currentTarget
      return (first === 'rating' ? form.querySelector('input[name=rating]') : form.querySelector(`[name="${first}"]`))?.focus()
    }
    setBusy(true)
    try {
      await postReview(flavour.id, v)
      play('success')
      show({ message: 'Thanks for your review! 🍦' })
      setV({ rating: 0, text: '' })
      reload(); refresh()
    } catch (err) {
      show({ message: err.errors?.text ?? err.message })
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id) => {
    try {
      await deleteReview(id)
      play('remove'); reload(); refresh()
    } catch (err) {
      show({ message: err.message })
    }
  }

  return (
    <section className="mt-5 pt-4" aria-labelledby="reviews-title">
      <SectionTitle id="reviews-title" eyebrow="Reviews" className="mb-4">What people say about {flavour.name}</SectionTitle>
      <Row className="g-4">
        <Col lg={4}>
          <div className="panel text-center mb-4">
            <div className="display-3 font-display" aria-label={`Average rating ${avg} out of 5`}>{avg.toFixed(1)}</div>
            <StarRow value={Math.round(avg)} />
            <p className="small text-soft mt-2 mb-0">Based on {count} reviews</p>
          </div>

          {!user && <p className="panel"><Link to="/login" state={{ from: pathname }}>Log in</Link> to write a review.</p>}
          {user && !isAdmin && reviewed && <p className="panel" role="status">✅ You have reviewed this flavour. Delete your review to write a new one.</p>}
          {user && !isAdmin && !reviewed && <form className="panel" onSubmit={submit} noValidate>
            <h3 className="h5 mb-3">Write a review</h3>
            <div className="mb-3"><StarInput value={v.rating} onChange={(n) => set('rating', n)} error={errors.rating} /></div>
            <div className="mb-3">
              <label htmlFor="rv-text" className="form-label fw-semibold">Your review</label>
              <textarea id="rv-text" name="text" rows={4} maxLength={400} className={`form-control ${errors.text ? 'is-invalid' : ''}`} value={v.text} onChange={(e) => set('text', e.target.value)} aria-invalid={!!errors.text} aria-describedby={errors.text ? 'rv-text-err' : undefined} />
              <div className="d-flex justify-content-between">
                <span>{errors.text && <span id="rv-text-err" className="invalid-msg" role="alert">{errors.text}</span>}</span>
                <span className="small text-soft">{v.text.length}/400</span>
              </div>
            </div>
            <button type="submit" className="btn btn-scoop w-100" disabled={busy}>Submit review</button>
          </form>}
        </Col>

        <Col lg={8}>
          <ul className="list-unstyled d-grid gap-3 mb-0">
            <AnimatePresence initial={false}>
              {all.map((r) => (
                <motion.li
                  key={r.id}
                  layout
                  className="review-card"
                  initial={{ opacity: 0, y: -20, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                >
                  <div className="d-flex align-items-center gap-3 mb-2">
                    <span className="avatar" aria-hidden="true">{r.name[0]}</span>
                    <div className="flex-grow-1">
                      <strong>{r.name}</strong> {r.mine && <span className="tag ms-1">Your review</span>}
                      <div className="small text-soft">{r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : r.when}</div>
                    </div>
                    <StarRow value={r.rating} />
                    {(r.mine || (isAdmin && r.createdAt)) && (
                      <button type="button" className="btn btn-sm text-danger p-1" onClick={() => remove(r.id)} aria-label={r.mine ? 'Delete your review' : `Delete review by ${r.name}`}>
                        <FaTrash aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mb-0">{r.text}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <p className="small text-soft mt-3">Older reviews are demo content.{error && ' We could not load customers’ reviews just now.'}</p>
        </Col>
      </Row>
    </section>
  )
}
