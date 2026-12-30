import { Link } from 'react-router-dom'
import { FaEye, FaPlus } from 'react-icons/fa'
import SafeImage from '@/shared/ui/SafeImage'
import Rating from '@/features/reviews/Rating'
import DietTags from './DietTags'
import WishlistButton from '@/features/wishlist/WishlistButton'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import { useEffects } from '@/shared/context/EffectsContext'
import { useFly } from '@/features/cart/FlyContext'
import { useReviews } from '@/features/reviews/ReviewsContext'
import { useQuickView } from './QuickViewContext'
import { formatINR } from '@/shared/utils/pricing'

/** A flavour: a picture above its text on wide screens, a compact row on phones. */
export default function ProductCard({ flavour, eagerImage = false }) {
  const { addToCart } = useFly()
  const { isAdmin } = useAuth()
  const { reduceMotion } = useEffects()
  const { t, tr } = useT()
  const { ratingOf } = useReviews()
  const { openQuickView } = useQuickView()
  const rating = ratingOf(flavour)
  const name = tr(flavour.name)

  const handleAdd = (e) => {
    const img = e.currentTarget.closest('.sd-card').querySelector('img')
    addToCart({ id: flavour.id, size: 'small', toppings: [], qty: 1, sourceEl: img, imageSrc: flavour.image })
  }

  // the picture leans towards the mouse; the sizes are in parlour.css
  const lean = (e) => {
    if (reduceMotion || e.pointerType !== 'mouse') return
    const b = e.currentTarget.getBoundingClientRect(), pic = e.currentTarget.style
    pic.setProperty('--ry', ((e.clientX - b.left) / b.width - 0.5).toFixed(3)); pic.setProperty('--rx', (0.5 - (e.clientY - b.top) / b.height).toFixed(3))
  }
  const straight = (e) => { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry') }

  return (
    <article className={`sd-card fl-card ${flavour.soldOut ? 'is-out' : ''}`}>
      <WishlistButton id={flavour.id} name={name} className="heart-card" />
      <div className="img-wrap" onPointerMove={lean} onPointerLeave={straight}><span className="orn-cap" aria-hidden="true" />
        <Link to={`/menu/${flavour.id}`} className="img-box d-block" aria-label={t('card.view', 'View details for {name}', { name })} tabIndex={-1}>
          <SafeImage src={flavour.image} alt={t('card.alt', '{name} ice cream', { name })} eager={eagerImage} />
        </Link>
        <button type="button" className="qv-btn" onClick={(e) => openQuickView(flavour, e.currentTarget.closest('.img-wrap').querySelector('img'))} aria-label={`${t('card.quick', 'Quick view')}, ${name}`}>
          <FaEye aria-hidden="true" /> {t('card.quick', 'Quick view')}
        </button>
      </div>
      <div className="fl-body">
        <div className="fl-top">
          <h3><Link to={`/menu/${flavour.id}`}>{name}</Link></h3>
          <Rating value={rating.value} reviews={rating.count} />
        </div>
        <p className="fl-desc clamp-2">{tr(flavour.description)}</p>
        <DietTags flavour={flavour} />
        {!flavour.soldOut && flavour.stock <= 5 && <p className="small fw-semibold text-warn mb-0">{t('card.only', `Only ${flavour.stock} left`, { n: flavour.stock })}</p>}
        <div className="fl-buy">
          <span className="price" aria-label={t('card.price', 'Price {n} rupees', { n: flavour.price })}>{formatINR(flavour.price)}</span>
          {isAdmin ? (
            <Link to="/admin?tab=menu" className="btn btn-outline-scoop">{t('card.manage', 'Manage')}</Link>
          ) : flavour.soldOut ? (
            <button type="button" className="btn btn-scoop" disabled aria-label={`${name}, ${t('card.sold', 'Sold out')}`}>{t('card.sold', 'Sold out')}</button>
          ) : (
            <button type="button" className="btn btn-scoop" onClick={handleAdd} aria-label={`${t('card.add', 'Add to Cart')}, ${name}`}>
              <FaPlus aria-hidden="true" /> {t('card.addShort', 'Add')}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
