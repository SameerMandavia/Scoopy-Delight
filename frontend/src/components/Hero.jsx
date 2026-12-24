import { Fragment } from 'react'
import { getSeason } from '../data/seasons'
import { useT } from '../context/LanguageContext'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { useEffects } from '../context/EffectsContext'
import { useSeason } from '../context/SeasonContext'
import HeroCone from './HeroCone'
import RotatingBadge from './RotatingBadge'
import RotatingWord from './RotatingWord'

const COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0', '#ffffff']
// Deterministic pseudo-random sprinkles (pure, so no re-render flicker)
const SPRINKLES = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  color: COLORS[i % COLORS.length],
  duration: 6 + ((i * 7) % 6),
  delay: -((i * 13) % 10),
  rotate: (i * 47) % 180,
}))

const SCOOPS = [
  { size: 70, top: '8%', left: '4%', bg: '#ff8fb1', delay: 0, depth: 38 },
  { size: 52, top: '60%', left: '0%', bg: '#ffc83d', delay: 1.2, depth: 24 },
  { size: 60, top: '14%', right: '2%', bg: '#7fdcb5', delay: 0.6, depth: -34 },
  { size: 42, top: '70%', right: '6%', bg: '#8e7cf0', delay: 1.8, depth: -22 },
]

const HEADLINE = ['Life', 'is', 'better', 'with', 'a']
const AVATARS = ['A', 'P', 'R', 'M']

/** One floating scoop: CSS handles the bobbing, framer-motion handles the cursor parallax on the wrapper. */
function ParallaxScoop({ s, mx, my }) {
  const x = useTransform(mx, (v) => v * s.depth)
  const y = useTransform(my, (v) => v * s.depth * 0.7)
  return (
    <motion.span className="scoop-layer" aria-hidden="true" style={{ top: s.top, left: s.left, right: s.right, x, y }}>
      <span className="floating-scoop" style={{ width: s.size, height: s.size, background: s.bg, animationDelay: `${s.delay}s` }} />
    </motion.span>
  )
}

/** Glass info card that drifts with the cursor and bobs on its own. */
function FloatCard({ className, depth, mx, my, delay = 0, children }) {
  const x = useTransform(mx, (v) => v * depth)
  const y = useTransform(my, (v) => v * depth * 0.7)
  return (
    <motion.div className={`hero-card ${className}`} style={{ x, y }} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 14, delay }}>
      <motion.div animate={{ y: [0, -9, 0] }} transition={{ duration: 4.5 + delay, repeat: Infinity, ease: 'easeInOut' }}>{children}</motion.div>
    </motion.div>
  )
}

export default function Hero() {
  const { reduceMotion: reduce } = useEffects()
  const { season } = useSeason()
  const { t } = useT()
  // pointer position inside the hero, -0.5 .. 0.5, eased with a spring
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const mx = useSpring(px, { stiffness: 70, damping: 16 })
  const my = useSpring(py, { stiffness: 70, damping: 16 })
  const coneX = useTransform(mx, (v) => v * 22)
  const coneY = useTransform(my, (v) => v * 14)
  const coneRotate = useTransform(mx, (v) => v * 5)
  const blobX = useTransform(mx, (v) => v * -30)
  const blobY = useTransform(my, (v) => v * -20)
  const badgeX = useTransform(mx, (v) => v * 18)
  const badgeY = useTransform(my, (v) => v * 12)

  const onMove = (e) => {
    if (reduce || e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    px.set((e.clientX - r.left) / r.width - 0.5)
    py.set((e.clientY - r.top) / r.height - 0.5)
  }
  const onLeave = () => { px.set(0); py.set(0) }

  return (
    <section className="hero" aria-labelledby="hero-title" onPointerMove={onMove} onPointerLeave={onLeave}>
      <span className="hero-aurora a1" aria-hidden="true" />
      <span className="hero-aurora a2" aria-hidden="true" />
      <div className="sprinkles" aria-hidden="true">
        {SPRINKLES.map((s, i) => (
          <span
            key={i}
            className="sprinkle"
            style={{ left: s.left, background: s.color, animationDuration: `${s.duration}s`, animationDelay: `${s.delay}s`, rotate: `${s.rotate}deg` }}
          />
        ))}
      </div>
      <Container className="position-relative" style={{ zIndex: 1 }}>
        <Row className="align-items-center gy-4">
          <Col lg={6} className="order-2 order-lg-1 text-center text-lg-start">
            <motion.p className="tag mb-3 hero-tag" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <span className="pulse-dot" aria-hidden="true" /> {t(`pill.${season}`, getSeason(season).pill)}
            </motion.p>

            <h1 id="hero-title">
              <span className="visually-hidden">Life is better with a scoop of joy</span>
              <span aria-hidden="true">
                {HEADLINE.map((w, i) => (
                  // the space lives OUTSIDE the overflow:hidden mask, otherwise it collapses and words run together
                  <Fragment key={w}>
                    <span className="word-mask">
                      <motion.span className="word" initial={{ y: '115%', rotate: 6 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 150, damping: 17, delay: 0.1 + i * 0.07 }}>{w}</motion.span>
                    </span>{' '}
                  </Fragment>
                ))}
                <br className="d-none d-sm-block" />
                <RotatingWord />
              </span>
            </h1>

            <motion.p className="lead text-soft my-3" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
              Handcrafted flavours, dreamy toppings and doorstep delivery. Pick your favourite and let the happiness melt in.
            </motion.p>

            <motion.div className="d-flex gap-3 justify-content-center justify-content-lg-start flex-wrap" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
              <Link to="/menu" className="btn btn-scoop btn-lg btn-shine btn-pulse">Order Now</Link>
              <Link to="/build" className="btn btn-outline-scoop btn-lg">Build a Sundae</Link>
            </motion.div>

            <motion.div className="hero-proof" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
              <div className="avatars" aria-hidden="true">
                {AVATARS.map((a, i) => <span key={a} style={{ zIndex: 4 - i }}>{a}</span>)}
              </div>
              <div className="text-start">
                <div className="proof-stars" aria-hidden="true">★★★★★ <strong>4.9</strong></div>
                <div className="small text-soft">Loved by 12,000+ happy scoopers<span className="visually-hidden">, rated 4.9 out of 5</span></div>
              </div>
            </motion.div>
          </Col>

          <Col lg={6} className="order-1 order-lg-2">
            <div className="hero-img-wrap">
              <motion.div className="blob blob-morph" aria-hidden="true" style={{ width: 'min(86%, 380px)', aspectRatio: '1', x: blobX, y: blobY }} />
              {SCOOPS.map((s, i) => <ParallaxScoop key={i} s={s} mx={mx} my={my} />)}

              <motion.div className="hero-badge-pos" style={{ x: badgeX, y: badgeY }} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 1.2 }}>
                <RotatingBadge />
              </motion.div>

              <FloatCard className="card-rating" depth={30} mx={mx} my={my} delay={1.3}>
                <span className="hc-ico" aria-hidden="true">⭐</span>
                <span><strong>4.9</strong><small>455 reviews</small></span>
              </FloatCard>
              <FloatCard className="card-delivery" depth={-26} mx={mx} my={my} delay={1.5}>
                <span className="hc-ico" aria-hidden="true">🚚</span>
                <span><strong>30 min</strong><small>Fast delivery</small></span>
              </FloatCard>

              <motion.div className="hero-cone-pos" style={{ x: coneX, y: coneY, rotate: coneRotate }}>
                <HeroCone />
              </motion.div>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  )
}
