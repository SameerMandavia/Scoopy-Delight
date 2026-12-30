import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import StarInput from '@/features/reviews/StarInput'
import { useAuth } from '@/features/auth/AuthContext'
import { useCatalog } from '@/shared/context/CatalogContext'
import { postReview } from '@/features/reviews/reviews'
import { useToast } from '@/shared/context/ToastContext'
import { useSound } from '@/shared/context/SoundContext'
import { fill, useT } from '@/shared/context/LanguageContext'
import { getFlavour } from '@/shared/data/flavours'
import { ratedFlavours, saveRated } from './orders'

function Row({ order, flavour, done, onDone }) {
  const { refresh } = useCatalog()
  const { show } = useToast()
  const { play } = useSound()
  const { t, tr } = useT()
  const name = tr(flavour.name)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [err, setErr] = useState({})
  const tid = `rate-${flavour.id}`
  if (done) return <li className="panel d-flex align-items-center gap-2" role="status">✅ <span>{fill(t('rate.thanksFor', 'Thanks for reviewing {name}!'), { name: <strong>{name}</strong> })}</span></li>
  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!rating) errs.rating = 'Please choose a star rating.'
    if (text.trim().length < 10) errs.text = 'Please write at least 10 characters.'
    setErr(errs)
    if (Object.keys(errs).length) return e.currentTarget.querySelector(errs.rating ? 'input[name=rating]' : 'textarea')?.focus()
    try {
      await postReview(flavour.id, { rating, text })
    } catch (error) {
      show({ message: error.errors?.text ?? error.message })
      if (error.status === 409) onDone(flavour.id) // reviewed earlier
      return
    }
    play('success'); show({ message: `${t('rate.thanksFor', 'Thanks for reviewing {name}!', { name })} 🍦` })
    refresh(); onDone(flavour.id)
  }
  return (
    <li className="panel">
      <form onSubmit={submit} noValidate>
        <h3 className="h6">{name}</h3>
        <StarInput value={rating} onChange={(n) => { setRating(n); setErr((x) => ({ ...x, rating: undefined })) }} error={err.rating} />
        <label htmlFor={tid} className="form-label fw-semibold mt-2">{t('rev.yours', 'Your review')}</label>
        <textarea id={tid} rows={2} className={`form-control ${err.text ? 'is-invalid' : ''}`} value={text} maxLength={400} aria-invalid={!!err.text} aria-describedby={err.text ? `${tid}-err` : undefined}
          onChange={(e) => { setText(e.target.value); setErr((x) => ({ ...x, text: undefined })) }} />
        {err.text && <span id={`${tid}-err`} className="invalid-msg" role="alert">{tr(err.text)}</span>}
        <button type="submit" className="btn btn-scoop btn-sm mt-2">{t('rate.send', 'Submit review')}</button>
      </form>
    </li>
  )
}

/** After delivery: one quick review form per flavour in the order. Each flavour can be reviewed once per order. */
export default function RateOrder({ order }) {
  const { t } = useT()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [rated, setRated] = useState(() => ratedFlavours(order.id))
  const flavours = [...new Set(order.items.map((i) => i.id))].map(getFlavour).filter(Boolean)
  if (!flavours.length) return null
  const onDone = (id) => { const next = { ...rated, [id]: true }; setRated(next); saveRated(order.id, next) }
  if (!user) return <p className="panel mb-4"><Link to="/login" state={{ from: pathname }}>{t('auth.do', 'Log in')}</Link>{t('rate.login', ' to rate your scoops.')}</p>
  return (
    <section className="mb-4" aria-labelledby="rate-h">
      <h2 id="rate-h" className="h4">{t('rate.title', 'Rate your order')}</h2>
      <p className="text-soft">{t('rate.sub', 'Delivered! Tell us how it tasted.')}</p>
      <ul className="list-unstyled d-grid gap-3">{flavours.map((f) => <Row key={f.id} order={order} flavour={f} done={!!rated[f.id]} onDone={onDone} />)}</ul>
    </section>
  )
}
