import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { FaCartPlus, FaChevronLeft } from 'react-icons/fa'
import SafeImage from '../components/SafeImage'
import Rating from '../components/Rating'
import QuantityStepper from '../components/QuantityStepper'
import WishlistButton from '../components/WishlistButton'
import DietTags from '../components/DietTags'
import Recommendations from '../components/Recommendations'
import ReviewsSection from '../components/ReviewsSection'
import { useReviews } from '../context/ReviewsContext'
import NotFound from './NotFound'
import { getFlavour } from '../data/flavours'
import { SIZES, TOPPINGS } from '../data/config'
import { unitPrice, formatINR } from '../utils/pricing'
import { useT } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useFly } from '../context/FlyContext'

export default function ProductDetails() {
  const { id } = useParams()
  const flavour = getFlavour(id)
  const [size, setSize] = useState('small')
  const [toppings, setToppings] = useState([])
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const imgBox = useRef(null)
  const buyPanel = useRef(null)
  const [panelVisible, setPanelVisible] = useState(true)
  const { addToCart } = useFly()
  const { ratingOf } = useReviews()
  const { isAdmin } = useAuth()
  const { t } = useT()

  // phones: show a sticky price + Add bar once the main add-to-cart panel scrolls out of view
  useEffect(() => {
    const el = buyPanel.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(([e]) => setPanelVisible(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [isAdmin, flavour?.id])
  const stickyOn = !!flavour && !isAdmin && !flavour.soldOut && !panelVisible
  useEffect(() => {
    document.body.classList.toggle('has-sticky-add', stickyOn)
    return () => document.body.classList.remove('has-sticky-add')
  }, [stickyOn])

  if (!flavour) return <NotFound message="We couldn't find that flavour." />

  const unit = unitPrice(flavour.price, size, toppings)
  const toggleTopping = (tid) => setToppings((cur) => (cur.includes(tid) ? cur.filter((t) => t !== tid) : [...cur, tid]))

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
          <div ref={imgBox} className="sd-card" style={{ height: 'auto' }}>
            <WishlistButton id={flavour.id} name={flavour.name} className="heart-card" />
            <div className="img-box" style={{ aspectRatio: '4 / 3' }}>
              <SafeImage src={flavour.image} alt={`${flavour.name} ice cream`} eager />
            </div>
          </div>
        </Col>
        <Col lg={6}>
          <span className="tag mb-2">{flavour.category}</span>
          <h1 className="display-6">{flavour.name}</h1>
          <Rating value={ratingOf(flavour).value} reviews={ratingOf(flavour).count} />
          <p className="text-soft mt-3 mb-2">{flavour.description}</p>
          <DietTags flavour={flavour} className="mb-3" />

          {isAdmin ? (
            <div className="panel">
              <p className="mb-3">You’re signed in as admin. Orders are placed by customers.</p>
              <Link to="/admin?tab=menu" className="btn btn-scoop">Edit price &amp; availability</Link>
            </div>
          ) : (
          <>
          <fieldset className="mb-4">
            <legend className="h6">{t('pd.size', 'Choose size')}</legend>
            <div className="d-grid gap-2">
              {SIZES.map((s) => (
                <label key={s.id} className="opt">
                  <span className="d-flex align-items-center gap-2">
                    <input type="radio" name="size" className="form-check-input mt-0" checked={size === s.id} onChange={() => setSize(s.id)} />
                    <span><strong>{s.label}</strong> <span className="text-soft small">· {s.volume}</span></span>
                  </span>
                  <span className="fw-semibold">{s.extra ? `+${formatINR(s.extra)}` : 'Base'}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mb-4">
            <legend className="h6">{t('pd.toppings', 'Add toppings')} <span className="text-soft fw-normal small">(+₹20 each)</span></legend>
            <div className="row g-2">
              {TOPPINGS.map((t) => (
                <div className="col-12 col-sm-6" key={t.id}>
                  <label className="opt h-100">
                    <span className="d-flex align-items-center gap-2">
                      <input type="checkbox" className="form-check-input mt-0" checked={toppings.includes(t.id)} onChange={() => toggleTopping(t.id)} />
                      {t.label}
                    </span>
                    <span className="small fw-semibold">+{formatINR(t.price)}</span>
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          <div ref={buyPanel} className="panel d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <div className="small text-soft">{t('pd.total', 'Total')}</div>
              <div className="price fs-2" aria-live="polite" data-testid="live-price">{formatINR(unit * qty)}</div>
              {qty > 1 && <div className="small text-soft">{formatINR(unit)} each</div>}
            </div>
            <QuantityStepper value={qty} onChange={setQty} label="Quantity" />
            <button type="button" className="btn btn-scoop btn-lg" onClick={handleAdd} disabled={flavour.soldOut}>
              <FaCartPlus aria-hidden="true" /> {flavour.soldOut ? t('card.sold', 'Sold out') : t('card.add', 'Add to Cart')}
            </button>
          </div>
          {added && <p className="mt-3 mb-0 text-success fw-semibold" role="status">{flavour.name} added!  <Link to="/cart">View cart</Link></p>}
          </>
          )}
        </Col>
      </Row>
      {stickyOn && (
        <div className="sticky-add d-lg-none" role="region" aria-label="Quick add to cart">
          <div><div className="small text-soft">{flavour.name}</div><div className="price">{formatINR(unit * qty)}</div></div>
          <button type="button" className="btn btn-scoop" onClick={handleAdd}><FaCartPlus aria-hidden="true" /> {t('card.add', 'Add to Cart')}</button>
        </div>
      )}
      <ReviewsSection flavour={flavour} />
      <Recommendations exclude={[flavour.id]} seeds={[flavour.id]} />
    </Container>
  )
}
