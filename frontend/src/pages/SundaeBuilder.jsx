import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { FaCartPlus } from 'react-icons/fa'
import QuantityStepper from '@/shared/ui/QuantityStepper'
import StickyBar from '@/shared/ui/StickyBar'
import { SizePicker, ToppingPicker, VesselPicker } from '@/features/menu/Pickers'
import { FLAVOURS, getFlavour } from '@/shared/data/flavours'
import { MAX_QTY, SIZES, TOPPINGS } from '@/shared/data/config'
import { useT } from '@/shared/context/LanguageContext'
import useStickyBuy from '@/shared/hooks/useStickyBuy'
import { unitPrice, sundaeBase, formatINR, getSize, CUSTOM_ID } from '@/shared/utils/pricing'
import SundaeCone from '../components/SundaeCone'
import ArButton from '../components/ArButton'
import ShareButton from '@/shared/ui/ShareButton'
import { sundaeLink } from '@/features/orders/orders'
import { sundaeImage } from '../utils/sundaeImage'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useCart } from '@/features/cart/CartContext'
import { useFly } from '@/features/cart/FlyContext'

const START = ['vanilla-bean', 'strawberry-swirl', 'chocolate-fudge']
/** Scoops nobody has chosen yet start with a flavour that is in stock. A chosen one is never changed in secret. */
function fillPicks(chosen) {
  const spare = FLAVOURS.filter((f) => !f.soldOut && !START.includes(f.id)).map((f) => f.id)
  return START.map((start, i) => chosen[i] ?? (getFlavour(start).soldOut ? spare[i] ?? spare[0] ?? start : start))
}

export default function SundaeBuilder() {
  // the home-page hero links here with ?scoops=a,b,c to pre-fill the builder
  const [params] = useSearchParams()
  const fromUrl = (params.get('scoops') ?? '').split(',').filter((id) => getFlavour(id)).slice(0, 3)
  const [size, setSize] = useState(() => SIZES.find((s) => s.id === params.get('size'))?.id ?? SIZES.find((s) => s.scoops === fromUrl.length)?.id ?? 'medium')
  const [chosen, setChosen] = useState(() => START.map((_, i) => fromUrl[i])) // undefined = not chosen yet
  useCatalog() // stock may change while the page is open
  const picks = fillPicks(chosen)
  const [toppings, setToppings] = useState(() => TOPPINGS.map((x) => x.id).filter((id) => (params.get('toppings') ?? '').split(',').includes(id)))
  const [vessel, setVessel] = useState(params.get('vessel') === 'cup' ? 'cup' : 'cone')
  const [qty, setQty] = useState(() => Math.max(1, Math.min(MAX_QTY, Math.trunc(Number(params.get('qty'))) || 1)))
  const [added, setAdded] = useState(false)
  const [editing, setEditing] = useState(0) // which scoop the flavour list changes
  const previewRef = useRef(null)
  const buyRef = useRef(null)
  const stickyOn = useStickyBuy(buyRef)
  const { t, tr } = useT()
  const { addToCart } = useFly()
  const navigate = useNavigate()
  const { lines, removeItem } = useCart()
  const old = lines.find((l) => l.key === params.get('change') && l.scoops) // "Change this sundae" in the cart

  const n = getSize(size).scoops
  const active = Math.min(editing, n - 1)
  const scoops = picks.slice(0, n)
  const unit = unitPrice(sundaeBase(scoops), size, toppings)
  const setPick = (i, id) => setChosen((p) => p.map((x, j) => (j === i ? id : x)))
  const soldOut = scoops.findIndex((id) => getFlavour(id).soldOut) // first scoop that cannot be made, or -1

  const colors = scoops.map((id) => getFlavour(id).color)

  const add = () => {
    if (old) { removeItem(old.key); navigate('/cart') } // the new one takes its place
    addToCart({ id: CUSTOM_ID, name: 'Custom Sundae', size, toppings, qty, scoops, vessel, sourceEl: previewRef.current, imageSrc: sundaeImage({ scoops, toppings, vessel }) })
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
              <SundaeCone colors={colors} toppings={toppings} vessel={vessel} onPick={setEditing} hint={t('bs.turn', 'Drag to turn. Tap a scoop to choose it.')} />
            </div>
            <ArButton colors={colors} toppings={toppings} vessel={vessel} path={sundaeLink({ scoops, size, vessel, toppings })} />
            <ShareButton className="w-100 mt-2" text={t('share.sundae', 'Look at my sundae: {what}! Make yours here:', { what: scoops.map((id) => tr(getFlavour(id).name)).join(' + ') })} path={sundaeLink({ scoops, size, vessel, toppings })} />
          </div>
        </Col>
        <Col lg={7}>
          <VesselPicker legend={t('bs.vessel', '1. Cone or cup?')} value={vessel} onChange={setVessel} />
          <SizePicker legend={t('bs.size', '2. Pick a size')} value={size} onChange={setSize} />

          <fieldset className="mb-4">
            <legend className="pick-title">{n > 1 ? t('bs.flavours', '3. Choose a flavour for each scoop') : t('bs.flavour', '3. Choose your flavour')}</legend>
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
                <label key={f.id} className={`flav-chip ${f.soldOut ? 'is-out' : ''}`}>
                  <input type="radio" name={`scoop-${active}`} className="visually-hidden" checked={scoops[active] === f.id} disabled={f.soldOut} onChange={() => setPick(active, f.id)} />
                  <span className="dot" style={{ background: f.color }} aria-hidden="true" />
                  <span className="flav-name">{tr(f.name)}</span>{f.soldOut && <small>{t('card.sold', 'Sold out')}</small>}
                </label>
              ))}
            </div>
          </fieldset>

          <div role="status">{soldOut >= 0 && (
            <p className="sold-note">{t('bs.sold', '{name} is sold out right now. Please choose another flavour for scoop {n}.', { name: tr(getFlavour(scoops[soldOut]).name), n: soldOut + 1 })}
              {n > 1 && active !== soldOut && <> <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => setEditing(soldOut)}>{t('bs.fix', 'Go to scoop {n}', { n: soldOut + 1 })}</button></>}
            </p>
          )}</div>

          <ToppingPicker legend={t('bs.toppings', '4. Add toppings')} value={toppings} onChange={setToppings} />

          <div ref={buyRef} className="buy-row">
            <div>
              <div className="small text-soft">{t('pd.total', 'Total')}</div>
              <div className="price fs-2" aria-live="polite" data-testid="live-price">{formatINR(unit * qty)}</div>
              {qty > 1 && <div className="small text-soft">{t('cart.each', '{p} each', { p: formatINR(unit) })}</div>}
            </div>
            <QuantityStepper value={qty} onChange={setQty} />
            <button type="button" className="btn btn-scoop btn-lg" onClick={add} disabled={soldOut >= 0}><FaCartPlus aria-hidden="true" /> {old ? t('bs.save', 'Save changes') : t('card.add', 'Add to Cart')}</button>
          </div>
          <StickyBar show={stickyOn} label={t('bs.yours', 'Your sundae')} amount={unit * qty}>
            <button type="button" className="btn btn-scoop" onClick={add} disabled={soldOut >= 0}><FaCartPlus aria-hidden="true" /> {old ? t('bs.save', 'Save changes') : t('card.add', 'Add to Cart')}</button>
          </StickyBar>
          {added && <p className="mt-3 mb-0 text-success fw-semibold" role="status">{t('bs.added', 'Added!')} <Link to="/cart">{t('cart.view', 'View cart')}</Link></p>}
        </Col>
      </Row>
    </Container>
  )
}
