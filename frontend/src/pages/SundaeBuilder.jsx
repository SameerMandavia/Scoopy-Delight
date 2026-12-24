import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { motion } from 'framer-motion'
import { FaCartPlus } from 'react-icons/fa'
import QuantityStepper from '../components/QuantityStepper'
import { FLAVOURS, getFlavour } from '../data/flavours'
import { SIZES, TOPPINGS } from '../data/config'
import { unitPrice, sundaeBase, formatINR, getSize, CUSTOM_ID } from '../utils/pricing'
import { useFly } from '../context/FlyContext'

const SPRINKLE_COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0', '#ffffff']
const SPOTS = [[-40, -40], [-10, -62], [25, -50], [48, -22], [-55, -10], [5, -28], [35, -2], [-25, -14]]

function SundaePreview({ colors, toppings }) {
  const n = colors.length
  const centres = colors.map((_, i) => 310 - i * 78)
  const topY = centres[n - 1]
  const has = (t) => toppings.includes(t)
  return (
    <svg viewBox="0 0 400 560" className="sundae-svg" role="img" aria-label={`Preview of a ${n}-scoop sundae`}>
      <polygon points="130,330 270,330 200,545" fill="#e4a95a" />
      <path d="M145,362 L255,362 M162,405 L238,405 M178,448 L222,448 M130,330 L200,530 M270,330 L200,530" stroke="#c88838" strokeWidth="5" fill="none" opacity=".55" />
      {colors.map((c, i) => (
        <motion.g
          key={`${i}-${c}`}
          initial={{ scale: 0.4, y: -30, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 14 }}
          style={{ transformOrigin: `200px ${centres[i]}px` }}
        >
          <circle cx="200" cy={centres[i]} r="80" fill={c} />
          <ellipse cx="165" cy={centres[i] - 28} rx="16" ry="9" fill="#fff" opacity=".45" transform={`rotate(-30 165 ${centres[i] - 28})`} />
        </motion.g>
      ))}
      <g>
        {has('caramel') && <path d={`M135,${topY - 20} q16,34 32,0 q16,40 32,0 q16,40 32,0 q16,34 32,0`} fill="none" stroke="#c9803a" strokeWidth="9" strokeLinecap="round" />}
        {has('sprinkles') && SPOTS.map(([x, y], i) => <rect key={i} x={200 + x} y={topY + y} width="16" height="5" rx="2.5" fill={SPRINKLE_COLORS[i % 5]} transform={`rotate(${i * 40} ${200 + x} ${topY + y})`} />)}
        {has('choco-chips') && SPOTS.slice(0, 6).map(([x, y], i) => <ellipse key={i} cx={200 + x + 4} cy={topY + y + 10} rx="8" ry="5" fill="#4a2c1e" />)}
        {has('nuts') && SPOTS.slice(2, 8).map(([x, y], i) => <polygon key={i} points={`${200 + x},${topY + y + 4} ${200 + x + 9},${topY + y} ${200 + x + 7},${topY + y + 9}`} fill="#d9a066" />)}
        {has('cream') && <path d={`M158,${topY - 66} q42,-50 84,0 q-6,26 -42,22 q-36,4 -42,-22z`} fill="#fff" stroke="#f0e6f5" strokeWidth="2" />}
        {has('cherry') && <><circle cx="200" cy={topY - (has('cream') ? 96 : 76)} r="15" fill="#e53950" /><path d={`M200,${topY - (has('cream') ? 111 : 91)} q8,-22 24,-24`} stroke="#5b8a3c" strokeWidth="4" fill="none" /></>}
      </g>
    </svg>
  )
}

export default function SundaeBuilder() {
  // the home-page hero links here with ?scoops=a,b,c to pre-fill the builder
  const [params] = useSearchParams()
  const fromUrl = (params.get('scoops') ?? '').split(',').filter((id) => getFlavour(id)).slice(0, 3)
  const [size, setSize] = useState(() => SIZES.find((s) => s.id === params.get('size'))?.id ?? SIZES.find((s) => s.scoops === fromUrl.length)?.id ?? 'medium')
  const [picks, setPicks] = useState(() => {
    const defaults = ['vanilla-bean', 'strawberry-swirl', 'chocolate-fudge']
    return defaults.map((d, i) => fromUrl[i] ?? d)
  })
  const [toppings, setToppings] = useState([])
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const previewRef = useRef(null)
  const { addToCart } = useFly()

  const n = getSize(size).scoops
  const scoops = picks.slice(0, n)
  const unit = unitPrice(sundaeBase(scoops), size, toppings)
  const setPick = (i, id) => setPicks((p) => p.map((x, j) => (j === i ? id : x)))
  const toggleTopping = (id) => setToppings((c) => (c.includes(id) ? c.filter((t) => t !== id) : [...c, id]))

  const add = () => {
    addToCart({ id: CUSTOM_ID, name: 'Custom Sundae', size, toppings, qty, scoops, sourceEl: previewRef.current, imageSrc: '/images/custom-sundae.svg' })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <Container className="py-4 py-lg-5">
      <header className="text-center mb-4">
        <h1 className="display-6">Build your own sundae</h1>
        <p className="text-soft mb-0">Choose a size, mix up to 3 flavours and pile on the toppings.</p>
      </header>
      <Row className="g-4 g-lg-5">
        <Col lg={5}>
          <div className="position-sticky" style={{ top: 96 }}>
            <div ref={previewRef} className="panel sundae-stage">
              <SundaePreview colors={scoops.map((id) => getFlavour(id).color)} toppings={toppings} />
            </div>
          </div>
        </Col>
        <Col lg={7}>
          <fieldset className="mb-4">
            <legend className="h6">1. Pick a size</legend>
            <div className="row g-2">
              {SIZES.map((s) => (
                <div className="col-12 col-sm-4" key={s.id}>
                  <label className="opt h-100">
                    <span className="d-flex align-items-center gap-2">
                      <input type="radio" name="size" className="form-check-input mt-0" checked={size === s.id} onChange={() => setSize(s.id)} />
                      <span><strong>{s.label}</strong><br /><span className="small text-soft">{s.volume}</span></span>
                    </span>
                    <span className="small fw-semibold">{s.extra ? `+${formatINR(s.extra)}` : 'Base'}</span>
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          <div className="mb-4">
            <h2 className="h6">2. Choose your flavours</h2>
            {scoops.map((pick, i) => (
              <fieldset key={i} className="mb-3">
                <legend className="small fw-semibold text-soft">Scoop {i + 1}</legend>
                <div className="d-flex flex-wrap gap-2">
                  {FLAVOURS.map((f) => (
                    <label key={f.id} className="flav-chip">
                      <input type="radio" name={`scoop-${i}`} className="visually-hidden" checked={pick === f.id} onChange={() => setPick(i, f.id)} />
                      <span className="dot" style={{ background: f.color }} aria-hidden="true" />
                      {f.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          <fieldset className="mb-4">
            <legend className="h6">3. Add toppings <span className="text-soft fw-normal small">(+₹20 each)</span></legend>
            <div className="d-flex flex-wrap gap-2">
              {TOPPINGS.map((t) => (
                <label key={t.id} className="flav-chip">
                  <input type="checkbox" className="visually-hidden" checked={toppings.includes(t.id)} onChange={() => toggleTopping(t.id)} />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="panel d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <div className="small text-soft">Your sundae</div>
              <div className="price fs-2" aria-live="polite" data-testid="live-price">{formatINR(unit * qty)}</div>
              <div className="small text-soft">Scoops avg {formatINR(sundaeBase(scoops))} + size + toppings{qty > 1 ? ` · ${formatINR(unit)} each` : ''}</div>
            </div>
            <QuantityStepper value={qty} onChange={setQty} />
            <button type="button" className="btn btn-scoop btn-lg" onClick={add}><FaCartPlus aria-hidden="true" /> Add to Cart</button>
          </div>
          {added && <p className="mt-3 mb-0 text-success fw-semibold" role="status">Added! <Link to="/cart">View cart</Link></p>}
        </Col>
      </Row>
    </Container>
  )
}
