import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthContext'
import { Modal } from 'react-bootstrap'
import { motion } from 'framer-motion'
import { FaCartPlus } from 'react-icons/fa'
import SafeImage from '@/shared/ui/SafeImage'
import Rating from '@/features/reviews/Rating'
import QuantityStepper from '@/shared/ui/QuantityStepper'
import { useQuickView } from './QuickViewContext'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useReviews } from '@/features/reviews/ReviewsContext'
import { useT } from '@/shared/context/LanguageContext'
import { useFly } from '@/features/cart/FlyContext'
import { SIZES } from '@/shared/data/config'
import { unitPrice, formatINR, sizeName } from '@/shared/utils/pricing'

function Body({ flavour, origin, onClose }) {
  const [size, setSize] = useState('small')
  const [qty, setQty] = useState(1)
  const imgRef = useRef(null)
  const { addToCart } = useFly()
  const { isAdmin } = useAuth()
  const { t, tr } = useT()
  const { ratingOf } = useReviews()
  useCatalog() // prices may change while it is open
  const rating = ratingOf(flavour)
  const unit = unitPrice(flavour.price, size, [])

  const add = () => {
    addToCart({ id: flavour.id, size, toppings: [], qty, sourceEl: imgRef.current.querySelector('img'), imageSrc: flavour.image })
    onClose()
  }

  return (
    // grows out of the card it was opened from (offset + scale computed at click time)
    <motion.div
      className="qv-card"
      initial={origin ? { opacity: 0, x: origin.dx, y: origin.dy, scale: origin.scale } : { opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
    >
      <div ref={imgRef} className="qv-img">
        <SafeImage src={flavour.image} alt={t('card.alt', '{name} ice cream', { name: tr(flavour.name) })} eager />
      </div>
      <div className="qv-info">
        <span className="tag mb-2">{t(`cat.${flavour.category}`, flavour.category)}</span>
        <h2 id="qv-title" className="h3 mb-1">{tr(flavour.name)}</h2>
        <Rating value={rating.value} reviews={rating.count} />
        <p className="text-soft mt-2 mb-3">{tr(flavour.description)}</p>

        <fieldset className="mb-3">
          <legend className="small fw-semibold">{t('qv.size', 'Size')}</legend>
          <div className="d-flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <label key={s.id} className="flav-chip">
                <input type="radio" name="qv-size" className="visually-hidden" checked={size === s.id} onChange={() => setSize(s.id)} />
                {sizeName(s.id, t)}{s.extra ? ` +₹${s.extra}` : ''}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div className="price fs-3" aria-live="polite">{formatINR(unit * qty)}</div>
          <QuantityStepper value={qty} onChange={setQty} />
        </div>
        <div className="d-grid gap-2">
          {isAdmin ? <Link to="/admin?tab=menu" className="btn btn-scoop" onClick={onClose}>{t('card.manage', 'Manage in admin')}</Link> : <button type="button" className="btn btn-scoop" onClick={add}><FaCartPlus aria-hidden="true" /> {t('card.add', 'Add to Cart')}</button>}
          <Link to={`/menu/${flavour.id}`} className="btn btn-outline-scoop" onClick={onClose}>{t('qv.more', 'Customise toppings & details')}</Link>
        </div>
      </div>
    </motion.div>
  )
}

export default function QuickViewModal() {
  const { t } = useT()
  const { flavour, origin, show, closeQuickView } = useQuickView()
  const { pathname } = useLocation()
  useEffect(() => { closeQuickView() }, [pathname, closeQuickView])

  return (
    <Modal show={show} onHide={closeQuickView} centered size="lg" aria-labelledby="qv-title" contentClassName="qv-content" dialogClassName="qv-dialog">
      <button type="button" className="qv-close" onClick={closeQuickView} aria-label={t('qv.close', 'Close quick view')}>×</button>
      {flavour && <Body key={flavour.id} flavour={flavour} origin={origin} onClose={closeQuickView} />}
    </Modal>
  )
}
