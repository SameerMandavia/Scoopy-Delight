import { Link } from 'react-router-dom'
import { FaCartPlus, FaEye } from 'react-icons/fa'
import SafeImage from './SafeImage'
import Rating from './Rating'
import DietTags from './DietTags'
import WishlistButton from './WishlistButton'
import { useAuth } from '../context/AuthContext'
import { useT } from '../context/LanguageContext'
import { useFly } from '../context/FlyContext'
import { useReviews } from '../context/ReviewsContext'
import { useQuickView } from '../context/QuickViewContext'
import { formatINR } from '../utils/pricing'

export default function ProductCard({ flavour, eagerImage = false }) {
  const { addToCart } = useFly()
  const { isAdmin } = useAuth()
  const { t } = useT()
  const { ratingOf } = useReviews()
  const { openQuickView } = useQuickView()
  const rating = ratingOf(flavour)

  const handleAdd = (e) => {
    const img = e.currentTarget.closest('.sd-card').querySelector('img')
    addToCart({ id: flavour.id, size: 'small', toppings: [], qty: 1, sourceEl: img, imageSrc: flavour.image })
  }

  return (
    <article className="sd-card">
      <WishlistButton id={flavour.id} name={flavour.name} className="heart-card" />
      <div className="img-wrap"><span className="orn-cap" aria-hidden="true" />
        <Link to={`/menu/${flavour.id}`} className="img-box d-block" aria-label={`View details for ${flavour.name}`} tabIndex={-1}>
          <SafeImage src={flavour.image} alt={`${flavour.name} ice cream`} eager={eagerImage} />
        </Link>
        <button type="button" className="qv-btn" onClick={(e) => openQuickView(flavour, e.currentTarget.closest('.img-wrap').querySelector('img'))} aria-label={`Quick view, ${flavour.name}`}>
          <FaEye aria-hidden="true" /> {t('card.quick', 'Quick view')}
        </button>
      </div>
      <div className="p-3 d-flex flex-column flex-grow-1">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
          <h3 className="h5 mb-0"><Link to={`/menu/${flavour.id}`} className="text-decoration-none text-reset">{flavour.name}</Link></h3>
          <span className="tag">{flavour.category}</span>
        </div>
        <Rating value={rating.value} reviews={rating.count} />
        <p className="text-soft small mt-2 mb-2 clamp-2">{flavour.description}</p>
        <DietTags flavour={flavour} />
        {!flavour.soldOut && flavour.stock <= 5 && <p className="small fw-semibold text-warn mb-0 mt-1">{t('card.only', `Only ${flavour.stock} left`, { n: flavour.stock })}</p>}
        <div className="d-flex justify-content-between align-items-center mt-auto pt-2">
          <span className="price" aria-label={`Price ${flavour.price} rupees`}>{formatINR(flavour.price)}</span>
          {isAdmin ? (
            <Link to="/admin?tab=menu" className="btn btn-outline-scoop btn-sm">{t('card.manage', 'Manage')}</Link>
          ) : (
          <button type="button" className="btn btn-scoop btn-sm" onClick={handleAdd} disabled={flavour.soldOut} aria-label={flavour.soldOut ? `${flavour.name} ${t('card.sold', 'is sold out')}` : `${t('card.add', 'Add to Cart')}, ${flavour.name}`}>
            <FaCartPlus aria-hidden="true" /> {flavour.soldOut ? t('card.sold', 'Sold out') : t('card.add', 'Add to Cart')}
          </button>
          )}
        </div>
      </div>
    </article>
  )
}
