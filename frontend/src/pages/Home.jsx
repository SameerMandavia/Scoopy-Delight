import { Link } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import XmasBanner from '../components/XmasBanner'
import RainBanner from '../components/RainBanner'
import FestivalBanner from '../components/FestivalBanner'
import Hero from '../components/Hero'
import ProductCard from '../components/ProductCard'
import Reveal from '../components/Reveal'
import WaveDivider from '../components/WaveDivider'
import DripDivider from '../components/DripDivider'
import Ticker from '../components/Ticker'
import SectionTitle from '../components/SectionTitle'
import Rating from '../components/Rating'
import { FLAVOURS } from '../data/flavours'
import { CATEGORIES } from '../data/categories'
import { REVIEWS } from '../data/reviews'

export default function Home() {
  const bestsellers = FLAVOURS.filter((f) => f.bestseller).slice(0, 4)
  return (
    <>
      <XmasBanner />
      <RainBanner />
      <FestivalBanner />
      <Hero />
      <DripDivider />

      <section className="section pt-2" aria-labelledby="best-title">
        <Container>
          <Reveal className="text-center mb-5">
            <SectionTitle id="best-title" eyebrow="Crowd favourites">Our Bestsellers</SectionTitle>
          </Reveal>
          <Row className="g-4 row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4">
            {bestsellers.map((f, i) => (
              <Col key={f.id}><Reveal delay={i * 0.08} className="h-100"><ProductCard flavour={f} /></Reveal></Col>
            ))}
          </Row>
          <div className="text-center mt-5"><Link to="/menu" className="btn btn-outline-scoop">See full menu</Link></div>
        </Container>
      </section>

      <Ticker />
      <div style={{ background: 'var(--sd-cream)', lineHeight: 0 }}><WaveDivider fill="var(--sd-mint-soft)" /></div>
      <section className="section bg-mint-grad" style={{ marginTop: -1 }} aria-labelledby="cat-title">
        <Container>
          <Reveal className="text-center mb-5">
            <SectionTitle id="cat-title" eyebrow="Find your mood">Shop by Category</SectionTitle>
          </Reveal>
          <Row className="g-3 row-cols-2 row-cols-md-3 row-cols-lg-5">
            {CATEGORIES.map((c, i) => (
              <Col key={c.id}>
                <Reveal delay={i * 0.06} className="h-100">
                  <Link to={`/menu?category=${c.id}`} className="cat-card" style={{ background: c.color }}>
                    <span className="emoji" aria-hidden="true">{c.emoji}</span>
                    <h3 className="h5 mt-2 mb-1">{c.id}</h3>
                    <span className="small">{c.blurb}</span>
                  </Link>
                </Reveal>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      <section className="section" aria-labelledby="offer-title">
        <Container>
          <Reveal>
            <div className="offer-banner text-center">
              <p className="mb-1 fw-semibold">Limited-time treat</p>
              <h2 id="offer-title" className="display-6">Get 10% off your scoops!</h2>
              <p className="mb-3">Use the code at checkout. Free delivery on orders above ₹499.</p>
              <span className="code" aria-label="Coupon code SCOOP10">SCOOP10</span>
              <div className="mt-4"><Link to="/menu" className="btn btn-light btn-lg">Grab the deal</Link></div>
            </div>
          </Reveal>
        </Container>
      </section>

      <div style={{ background: 'var(--sd-cream)', lineHeight: 0 }}><WaveDivider fill="var(--sd-purple-soft)" /></div>
      <section className="section bg-purple-grad pb-5" style={{ marginTop: -1 }} aria-labelledby="rev-title">
        <Container>
          <Reveal className="text-center mb-5">
            <SectionTitle id="rev-title" eyebrow="Sweet words">What Our Customers Say</SectionTitle>
          </Reveal>
          <Row className="g-4 row-cols-1 row-cols-md-2 row-cols-lg-4">
            {REVIEWS.map((r, i) => (
              <Col key={r.id}>
                <Reveal delay={i * 0.08} className="h-100">
                  <figure className="review-card mb-0">
                    <Rating value={r.rating} />
                    <blockquote className="my-3 small">“{r.text}”</blockquote>
                    <figcaption className="d-flex align-items-center gap-2">
                      <span className="avatar" aria-hidden="true">{r.name[0]}</span>
                      <strong>{r.name}</strong>
                    </figcaption>
                  </figure>
                </Reveal>
              </Col>
            ))}
          </Row>
        </Container>
      </section>
    </>
  )
}
