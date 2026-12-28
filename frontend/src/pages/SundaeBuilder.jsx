import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { motion } from 'framer-motion'
import { FaCartPlus } from 'react-icons/fa'
import QuantityStepper from '../components/QuantityStepper'
import StickyBar from '../components/StickyBar'
import { SizePicker, ToppingPicker } from '../components/Pickers'
import { FLAVOURS, getFlavour } from '../data/flavours'
import { SIZES } from '../data/config'
import { useT } from '../context/LanguageContext'
import useStickyBuy from '../hooks/useStickyBuy'
import { unitPrice, sundaeBase, formatINR, getSize, CUSTOM_ID } from '../utils/pricing'
import { useEffects } from '../context/EffectsContext'
import useCone3D from '../hooks/useCone3D'
import { useFly } from '../context/FlyContext'

const SPRINKLE_COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0', '#ffffff']
const SPOTS = [[-40, -40], [-10, -62], [25, -50], [48, -22], [-55, -10], [5, -28], [35, -2], [-25, -14]]

// the 3D cone: bottom scoop first, with room above for whipped cream and a cherry
const CENTRES = [300, 217, 134]
const RADII = [79, 79, 79]
const FRAME = { width: 330, top: -62, bottom: 556 }

/** The flat drawing, and the same sundae in 3D as soon as the device can show it. */
function SundaeStage({ colors, toppings, onPick }) {
  const { t } = useT()
  const { reduceMotion } = useEffects()
  const { box, on } = useCone3D({ enabled: !reduceMotion, wait: 600, toppings, frame: FRAME, colors, centres: CENTRES, radii: RADII, onPick })
  return (
    <>
      <div className={`sundae-flat ${on ? 'is-away' : ''}`}><SundaePreview colors={colors} toppings={toppings} /></div>
      <div ref={box} className={`cone-3d ${on ? 'is-on' : ''}`} aria-hidden="true" />
      {on && <p className="stage-hint" aria-hidden="true">{t('bs.turn', 'Drag to turn. Tap a scoop to choose it.')}</p>}
    </>
  )
}

function SundaePreview({ colors, toppings }) {
  const { t: text } = useT()
  const n = colors.length
  const centres = colors.map((_, i) => 310 - i * 78)
  const topY = centres[n - 1]
  const has = (t) => toppings.includes(t)
  return (
    <svg viewBox="0 0 400 560" className="sundae-svg" role="img" aria-label={text('bs.preview', 'Preview of a {n}-scoop sundae', { n })}>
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
  const [editing, setEditing] = useState(0) // which scoop the flavour list changes
  const previewRef = useRef(null)
  const buyRef = useRef(null)
  const stickyOn = useStickyBuy(buyRef)
  const { t, tr } = useT()
  const { addToCart } = useFly()

  const n = getSize(size).scoops
  const active = Math.min(editing, n - 1)
  const scoops = picks.slice(0, n)
  const unit = unitPrice(sundaeBase(scoops), size, toppings)
  const setPick = (i, id) => setPicks((p) => p.map((x, j) => (j === i ? id : x)))

  const add = () => {
    addToCart({ id: CUSTOM_ID, name: 'Custom Sundae', size, toppings, qty, scoops, sourceEl: previewRef.current, imageSrc: '/images/custom-sundae.svg' })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <Container className="py-4 py-lg-5">
      <h1 className="display-6 mb-3">{t('bs.title', 'Build your own sundae')}</h1>
      <Row className="g-4 g-lg-5">
        <Col lg={5}>
          <div className="stick-lg">
            <div ref={previewRef} className="sundae-stage">
              <SundaeStage colors={scoops.map((id) => getFlavour(id).color)} toppings={toppings} onPick={setEditing} />
            </div>
          </div>
        </Col>
        <Col lg={7}>
          <SizePicker legend={t('bs.size', '1. Pick a size')} value={size} onChange={setSize} />

          <fieldset className="mb-4">
            <legend className="pick-title">{n > 1 ? t('bs.flavours', '2. Choose a flavour for each scoop') : t('bs.flavour', '2. Choose your flavour')}</legend>
            {n > 1 && (
              <div className="scoop-tabs" role="group" aria-label={t('bs.which', 'Scoop to change')}>
                {scoops.map((id, i) => (
                  <button key={i} type="button" aria-pressed={active === i} onClick={() => setEditing(i)}>
                    <span className="dot" style={{ background: getFlavour(id).color }} aria-hidden="true" />
                    <span><small>{t('bs.scoop', 'Scoop {n}', { n: i + 1 })}</small>{tr(getFlavour(id).name)}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="d-flex flex-wrap gap-2">
              {FLAVOURS.map((f) => (
                <label key={f.id} className="flav-chip">
                  <input type="radio" name={`scoop-${active}`} className="visually-hidden" checked={scoops[active] === f.id} onChange={() => setPick(active, f.id)} />
                  <span className="dot" style={{ background: f.color }} aria-hidden="true" />
                  {tr(f.name)}
                </label>
              ))}
            </div>
          </fieldset>

          <ToppingPicker legend={t('bs.toppings', '3. Add toppings')} value={toppings} onChange={setToppings} />

          <div ref={buyRef} className="buy-row">
            <div>
              <div className="small text-soft">{t('pd.total', 'Total')}</div>
              <div className="price fs-2" aria-live="polite" data-testid="live-price">{formatINR(unit * qty)}</div>
              {qty > 1 && <div className="small text-soft">{t('cart.each', '{p} each', { p: formatINR(unit) })}</div>}
            </div>
            <QuantityStepper value={qty} onChange={setQty} />
            <button type="button" className="btn btn-scoop btn-lg" onClick={add}><FaCartPlus aria-hidden="true" /> {t('card.add', 'Add to Cart')}</button>
          </div>
          <StickyBar show={stickyOn} label={t('bs.yours', 'Your sundae')} amount={unit * qty}>
            <button type="button" className="btn btn-scoop" onClick={add}><FaCartPlus aria-hidden="true" /> {t('card.add', 'Add to Cart')}</button>
          </StickyBar>
          {added && <p className="mt-3 mb-0 text-success fw-semibold" role="status">{t('bs.added', 'Added!')} <Link to="/cart">{t('cart.view', 'View cart')}</Link></p>}
        </Col>
      </Row>
    </Container>
  )
}
