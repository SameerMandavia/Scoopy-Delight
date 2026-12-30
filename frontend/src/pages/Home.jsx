import { useRef } from 'react'
import { useInView } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import XmasBanner from '@/features/seasons/XmasBanner'
import RainBanner from '@/features/seasons/RainBanner'
import FestivalBanner from '@/features/seasons/FestivalBanner'
import Hero from '../components/Hero'
import DripDivider from '../components/DripDivider'
import ProductCard from '@/features/menu/ProductCard'
import CustomerReviews from '@/features/reviews/CustomerReviews'
import { FLAVOURS } from '@/shared/data/flavours'
import { CATEGORIES } from '@/shared/data/categories'
import useOffer from '@/features/seasons/useOffer'
import { couponFor } from '@/shared/utils/coupons'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import { formatINR } from '@/shared/utils/pricing'

export default function Home() {
  const offer = useOffer('SCOOP10')
  const { t, tr } = useT()
  const { isAdmin } = useAuth()
  const counter = useRef(null)
  const counterSeen = useInView(counter, { once: true, amount: 0.35 })
  const bestsellers = FLAVOURS.filter((f) => f.bestseller).slice(0, 4)
  const tubs = CATEGORIES.map((c) => ({ ...c, flavours: FLAVOURS.filter((f) => f.category === c.id) })).filter((c) => c.flavours.length)
  return (
    <>
      <XmasBanner />
      <RainBanner />
      <FestivalBanner />
      <Hero />
      <DripDivider fill="var(--sd-pink-soft)" still />

      <Container as="section" className="block pt-3" aria-labelledby="best-title">
        <div className="block-head">
          <h2 id="best-title">{t('home.best', 'Bestsellers')}</h2>
          <Link to="/menu">{t('home.all', 'See all {n} flavours', { n: FLAVOURS.length })}</Link>
        </div>
        <div className="flavour-grid">
          {bestsellers.map((f) => <ProductCard key={f.id} flavour={f} />)}
        </div>
      </Container>

      <Container as="section" className="block" aria-labelledby="tubs-title">
        <div className="block-head"><h2 id="tubs-title">{t('home.tubs', 'In the freezer today')}</h2></div>
        <ul ref={counter} className={`counter list-unstyled mb-0 ${counterSeen ? 'is-seen' : ''}`}>
          {tubs.map((c) => (
            <li key={c.id}>
              <Link to={`/menu?category=${c.id}`} className="tub" style={{ background: c.color }}>
                <span className="tub-scoops" aria-hidden="true">
                  {c.flavours.map((f, i) => <i key={f.id} style={{ background: f.color, '--i': i }} />)}
                </span>
                <strong>{t(`cat.${c.id}`, c.id)}</strong>
                <span>{t('home.tub', '{n} flavours from {price}', { n: c.flavours.length, price: formatINR(Math.min(...c.flavours.map((f) => f.price))) })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>

      {!isAdmin && offer && (
        <section className="offer" aria-labelledby="offer-title">
          <Container>
            <h2 id="offer-title">{t('home.offer', '{p}% off with code {code}', { p: offer.percent, code: offer.code })}</h2>
            <p className="mb-0">{t('home.offerHow', 'Type it in your cart before you check out.')}{couponFor(offer) && <> {t('cart.worksOn', 'Works on: {names}', { names: couponFor(offer, t, tr) })}</>}</p>
          </Container>
        </section>
      )}

      <CustomerReviews />
    </>
  )
}
