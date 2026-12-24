import { Container, Row, Col } from 'react-bootstrap'
import Reveal from '../components/Reveal'
import SafeImage from '../components/SafeImage'
import WaveDivider from '../components/WaveDivider'
import { HOURS } from '../data/config'
import { FLAVOURS } from '../data/flavours'
import CountUp from '../components/CountUp'
import SectionTitle from '../components/SectionTitle'

const VALUES = [
  ['🥛', 'Real ingredients', 'Fresh milk, real fruit, no artificial colours.'],
  ['👩‍🍳', 'Small batches', 'Churned every morning so every scoop is fresh.'],
  ['💜', 'Made with joy', 'Recipes born from family kitchens and a lot of tasting.'],
]

export default function About() {
  return (
    <>
      <header className="position-relative text-center" style={{ background: 'linear-gradient(160deg, var(--sd-purple-soft), var(--sd-pink-soft))', padding: '3rem 0 5rem' }}>
        <Container><h1 className="display-5">About Scoopy Delight</h1><p className="text-soft mb-0">A tiny shop with a very big love for ice cream.</p></Container>
        <WaveDivider className="wave-bottom" />
      </header>
      <Container className="py-4 py-lg-5">
        <Row className="align-items-center g-4 g-lg-5">
          <Col md={6}>
            <Reveal>
              <SectionTitle>Our story</SectionTitle>
              <p>Scoopy Delight began in 2019 in a small home kitchen, where a simple pot of mango pulp turned into the neighbourhood’s favourite summer treat.</p>
              <p>Today we still churn in small batches, still taste every flavour ourselves, and still believe a scoop of ice cream can fix almost any bad day.</p>
            </Reveal>
          </Col>
          <Col md={6}>
            <Reveal><div className="sd-card"><div className="img-box"><SafeImage src="/images/mango-sorbet.svg" alt="Our signature mango sorbet scoop" /></div></div></Reveal>
          </Col>
        </Row>
        <Row className="g-3 mt-4 row-cols-2 row-cols-lg-4 text-center" aria-label="Scoopy Delight in numbers">
          {[
            [FLAVOURS.length, '', 'Handcrafted flavours'],
            [12000, '+', 'Happy customers'],
            [new Date().getFullYear() - 2019, '', 'Years of scooping'],
            [300, '+', 'Scoops served daily'],
          ].map(([n, suf, label], i) => (
            <Col key={label}>
              <Reveal delay={i * 0.08} className="h-100">
                <div className="panel h-100">
                  <div className="display-5 font-display text-accent"><CountUp to={n} suffix={suf} /></div>
                  <div className="small text-soft">{label}</div>
                </div>
              </Reveal>
            </Col>
          ))}
        </Row>
        <Row className="g-4 mt-4 row-cols-1 row-cols-md-3">
          {VALUES.map(([e, t, d], i) => (
            <Col key={t}><Reveal delay={i * 0.1} className="h-100"><div className="panel text-center h-100"><div className="fs-1" aria-hidden="true">{e}</div><h3 className="h5">{t}</h3><p className="text-soft mb-0">{d}</p></div></Reveal></Col>
          ))}
        </Row>
        <Reveal className="mt-5">
          <div className="panel" style={{ maxWidth: 520, margin: '0 auto' }}>
            <h2 className="h4">Opening hours</h2>
            <dl className="mb-0">{HOURS.map(([d, h]) => <div className="d-flex justify-content-between border-bottom py-2" key={d}><dt className="fw-normal">{d}</dt><dd className="mb-0 fw-semibold">{h}</dd></div>)}</dl>
          </div>
        </Reveal>
      </Container>
    </>
  )
}
