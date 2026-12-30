import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { FaCartPlus, FaChevronLeft } from 'react-icons/fa'
import SafeImage from '@/shared/ui/SafeImage'
import SundaeCone from '@/features/sundae/SundaeCone'
import ArButton from '@/features/sundae/ArButton'
import Rating from '@/features/reviews/Rating'
import QuantityStepper from '@/shared/ui/QuantityStepper'
import WishlistButton from '@/features/wishlist/WishlistButton'
import StickyBar from '@/shared/ui/StickyBar'
import { SizePicker, ToppingPicker } from './Pickers'
import DietTags from './DietTags'
import Recommendations from './Recommendations'
import ReviewsSection from '@/features/reviews/ReviewsSection'
import { useReviews } from '@/features/reviews/ReviewsContext'
import NotFound from '@/pages/NotFound'
import { getFlavour } from '@/shared/data/flavours'
import useStickyBuy from '@/shared/hooks/useStickyBuy'
import { unitPrice, formatINR, getSize } from '@/shared/utils/pricing'
import { useT } from '@/shared/context/LanguageContext'
import { useAuth } from '@/features/auth/AuthContext'
import { useCatalog } from '@/shared/context/CatalogContext'
import { PageSkeleton } from '@/shared/ui/Skeleton'
import { useFly } from '@/features/cart/FlyContext'

export default function ProductDetails() {
  const { id } = useParams()
  const flavour = getFlavour(id)
  const [size, setSize] = useState('small')
  const [toppings, setToppings] = useState([])
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const imgBox = useRef(null)
  const buyPanel = useRef(null)
  const { addToCart } = useFly()
  const { ratingOf } = useReviews()
  const { isAdmin } = useAuth()
  const { loaded } = useCatalog()
  const { t, tr } = useT()

  const stickyOn = useStickyBuy(buyPanel, !!flavour && !isAdmin && !flavour.soldOut)

  if (!flavour && !loaded) return <PageSkeleton /> // a new flavour that this browser has not heard of yet
  if (!flavour || flavour.hidden) return <NotFound message={t('pd.none', "We couldn't find that flavour.")} />

  const unit = unitPrice(flavour.price, size, toppings)

  const handleAdd = () => {
    addToCart({ id: flavour.id, size, toppings, qty, sourceEl: imgBox.current.querySelector('img'), imageSrc: flavour.image })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <Container className="py-4 py-lg-5">
      <Link to="/menu" className="d-inline-flex align-items-center gap-1 mb-3 text-decoration-none"><FaChevronLeft aria-hidden="true" /> {t('pd.back', 'Back to menu')}</Link>
      <Row className="g-4 g-lg-5">
        <Col lg={6}>
          <div ref={imgBox} className="photo photo-3d" style={{ '--tint': flavour.color }}>
            <WishlistButton id={flavour.id} name={tr(flavour.name)} className="heart-card" />
            <SundaeCone colors={Array(getSize(size).scoops).fill(flavour.color)} toppings={toppings} hint={t('pd.turn', 'Drag to turn')}>
              <SafeImage src={flavour.image} alt={t('card.alt', '{name} ice cream', { name: tr(flavour.name) })} eager />
            </SundaeCone>
          </div>
          <ArButton colors={Array(getSize(size).scoops).fill(flavour.color)} toppings={toppings} path={`/menu/${flavour.id}`} />
        </Col>
        <Col lg={6}>
          <h1 className="display-6">{tr(flavour.name)}</h1>
          <Rating value={ratingOf(flavour).value} reviews={ratingOf(flavour).count} />
          <p className="fs-5 mt-2 mb-2">{tr(flavour.description)}</p>
          <DietTags flavour={flavour} className="mb-4" />

          {isAdmin ? (
            <div className="panel">
              <p className="mb-3">You’re signed in as admin. Orders are placed by customers.</p>
              <Link to="/admin?tab=menu" className="btn btn-scoop">Edit price &amp; availability</Link>
            </div>
          ) : (
          <>
          <SizePicker legend={t('pd.size', 'Choose size')} value={size} onChange={setSize} />
          <ToppingPicker legend={t('pd.toppings', 'Add toppings')} value={toppings} onChange={setToppings} />

          <div ref={buyPanel} className="buy-row">
            <div>
              <div className="small text-soft">{t('pd.total', 'Total')}</div>
              <div className="price fs-2" aria-live="polite" data-testid="live-price">{formatINR(unit * qty)}</div>
              {qty > 1 && <div className="small text-soft">{t('cart.each', '{p} each', { p: formatINR(unit) })}</div>}
            </div>
            <QuantityStepper value={qty} onChange={setQty} />
            <button type="button" className="btn btn-scoop btn-lg" onClick={handleAdd} disabled={flavour.soldOut}>
              <FaCartPlus aria-hidden="true" /> {flavour.soldOut ? t('card.sold', 'Sold out') : t('card.add', 'Add to Cart')}
            </button>
          </div>
          {added && <p className="mt-3 mb-0 text-success fw-semibold" role="status">{t('pd.added', '{name} added!', { name: tr(flavour.name) })} <Link to="/cart">{t('cart.view', 'View cart')}</Link></p>}
          </>
          )}
        </Col>
      </Row>
      <StickyBar show={stickyOn} label={tr(flavour.name)} amount={unit * qty}>
        <button type="button" className="btn btn-scoop" onClick={handleAdd}><FaCartPlus aria-hidden="true" /> {t('card.add', 'Add to Cart')}</button>
      </StickyBar>
      <ReviewsSection flavour={flavour} />
      <Recommendations exclude={[flavour.id]} seeds={[flavour.id]} />
    </Container>
  )
}
