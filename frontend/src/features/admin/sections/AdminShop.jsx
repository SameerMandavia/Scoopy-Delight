import { useState } from 'react'
import Field, { fieldProps } from '@/shared/ui/Field'
import CloseShop from '../components/CloseShop'
import LoadError from '@/shared/ui/LoadError'
import OrderAlert from '../components/OrderAlert'
import StaffHead from '../components/StaffHead'
import { AdminSkeleton } from '@/shared/ui/Skeleton'
import useApi from '@/shared/hooks/useApi'
import { api } from '@/shared/utils/api'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useToast } from '@/shared/context/ToastContext'

const LINKS = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['x', 'X (Twitter)']]
const PRICES = [['deliveryFee', 'Delivery fee (₹)'], ['freeDeliveryAbove', 'Free delivery above (₹)'], ['medium', 'Medium: extra (₹)'], ['large', 'Large: extra (₹)'], ['topping', 'Each topping (₹)']]
const DAYS = [['weekday', 'Monday – Friday'], ['saturday', 'Saturday'], ['sunday', 'Sunday']]
const START = { open: '11:00', close: '22:00' } // when a closed day is opened again

/** "instagram.com/shop" is fine too: people rarely type https:// */
const link = (v) => (v.trim() && !/^[a-z]+:/i.test(v.trim()) ? `https://${v.trim()}` : v.trim())

/** "560038, 560001" or one on each line -> ['560038', '560001'] */
const pinList = (text) => [...new Set(text.split(/[\s,;]+/).filter(Boolean))]

function validate(contact, prices, hours, pins) {
  const e = {}
  if (contact.phone.trim() && !/^\+?\d[\d ()-]{6,18}\d$/.test(contact.phone.trim())) e.phone = 'Enter a phone number, like +91 80 1234 5678.'
  if (contact.email.trim() && !/^\S+@\S+\.\S+$/.test(contact.email.trim())) e.email = 'Enter a valid email address.'
  for (const [k] of LINKS) if (contact[k].trim() && !/^https:\/\/[^\s/]+\.\S+$/.test(link(contact[k]))) e[k] = 'Enter the link to your page, like https://instagram.com/yourshop'
  for (const [k] of PRICES) if (prices[k] === '') e[k] = 'Enter an amount in rupees.'
  if (prices.freeDeliveryAbove !== '' && Number(prices.freeDeliveryAbove) < 1) e.freeDeliveryAbove = 'Enter 1 or more. For free delivery on every order, set the delivery fee to 0.'
  for (const [k] of DAYS) if (hours[k] && !(hours[k].open && hours[k].close && hours[k].open < hours[k].close)) e[k] = 'Closing time must be after opening time, on the same day (23:59 at the latest).'
  const wrong = pins.find((pin) => !/^[1-9]\d{5}$/.test(pin))
  if (wrong) e.pins = `“${wrong.slice(0, 20)}” is not a PIN code. Enter all 6 digits without a space inside.`
  else if (pins.length > 500) e.pins = 'You can enter up to 500 PIN codes.'
  return e
}

function ShopForm({ shop }) {
  const [contact, setContact] = useState(shop.contact)
  const [prices, setPrices] = useState(() => Object.fromEntries(PRICES.map(([k]) => [k, `${shop.prices[k]}`])))
  const [hours, setHours] = useState(shop.hours)
  const [area, setArea] = useState({ pins: (shop.delivery?.pins ?? []).join(', ') })
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const { refresh } = useCatalog()
  const { show } = useToast()

  const forget = (name) => setErrors((e) => ({ ...e, [name]: undefined }))
  const changeContact = ({ target: { name, value } }) => { setContact((c) => ({ ...c, [name]: value })); forget(name) }
  const changePrice = ({ target: { name, value } }) => { setPrices((p) => ({ ...p, [name]: value.replace(/\D/g, '') })); forget(name) }
  const changeDay = (name, day) => { setHours((h) => ({ ...h, [name]: day })); forget(name) }

  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget, pins = pinList(area.pins), errs = validate(contact, prices, hours, pins), first = Object.keys(errs)[0]
    setErrors(errs)
    setProblem('')
    if (first) return form.querySelector(`#${first}`)?.focus()
    setBusy(true)
    try {
      const saved = await api('/admin/shop', { method: 'PUT', body: {
        contact: { ...contact, ...Object.fromEntries(LINKS.map(([k]) => [k, link(contact[k])])) },
        prices: Object.fromEntries(PRICES.map(([k]) => [k, Number(prices[k])])),
        hours,
        delivery: { pins },
      } })
      setContact(saved.contact)
      setArea({ pins: saved.delivery.pins.join(', ') })
      show({ message: 'Shop details saved.' })
      refresh()
    } catch (err) {
      if (err.errors) setErrors(Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k.split('.')[1].replace(/\[.*/, ''), v]))) // "contact.phone", "hours.sunday.open", "delivery.pins[3]"
      setProblem(err.message)
    } finally {
      setBusy(false)
    }
  }
  const c = (name) => fieldProps(name, contact, errors, changeContact)
  const count = pinList(area.pins).length
  const p = (name) => fieldProps(name, prices, errors, changePrice)
  return (
    <form onSubmit={submit} noValidate className="set-form">
      <section className="panel" aria-labelledby="shop-contact">
        <div className="set-about">
          <h2 id="shop-contact">Contact details</h2>
          <p>Address, phone and email are shown on the Contact page, the links at the bottom of every page. Leave a field empty to hide it.</p>
        </div>
        <div>
        <Field id="address" label="Address" error={errors.address}><input {...c('address')} maxLength={300} /></Field>
        <div className="coupon-form">
          <Field id="phone" label="Phone" error={errors.phone}><input {...c('phone')} type="tel" maxLength={20} /></Field>
          <Field id="email" label="Email" error={errors.email}><input {...c('email')} type="email" maxLength={254} /></Field>
          {LINKS.map(([k, label]) => <Field key={k} id={k} label={`${label} link`} error={errors[k]}><input {...c(k)} type="url" maxLength={200} /></Field>)}
        </div>
        </div>
      </section>

      <section className="panel" aria-labelledby="shop-hours">
        <div className="set-about">
          <h2 id="shop-hours">Opening hours</h2>
          <p>“Deliver now” and the delivery times follow these hours.</p>
        </div>
        <div>
        {DAYS.map(([k, label]) => (
          <fieldset key={k} className="mb-3">
            <legend className="form-label fw-semibold fs-6">{label}</legend>
            <div className="d-flex flex-wrap align-items-center gap-3">
              <label className="check-row mb-0"><input id={hours[k] ? undefined : k} type="checkbox" className="form-check-input" checked={!hours[k]} onChange={(e) => changeDay(k, e.target.checked ? null : shop.hours[k] ?? START)} />Closed</label>
              {hours[k] && <div className="d-flex align-items-center gap-2">
                <input id={k} type="time" className={`form-control ${errors[k] ? 'is-invalid' : ''}`} aria-label={`${label}: opens at`} value={hours[k].open} onChange={(e) => changeDay(k, { ...hours[k], open: e.target.value })} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-err` : undefined} />
                <span aria-hidden="true">–</span>
                <input type="time" className={`form-control ${errors[k] ? 'is-invalid' : ''}`} aria-label={`${label}: closes at`} value={hours[k].close} onChange={(e) => changeDay(k, { ...hours[k], close: e.target.value })} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-err` : undefined} />
              </div>}
            </div>
            {errors[k] && <span id={`${k}-err`} className="invalid-msg" role="alert">{errors[k]}</span>}
          </fieldset>
        ))}
        </div>
      </section>

      <section className="panel" aria-labelledby="shop-prices">
        <div className="set-about">
          <h2 id="shop-prices">Delivery and extras</h2>
          <p>These count from the next order. The price of each flavour is in Menu.</p>
        </div>
        <div className="coupon-form">
          {PRICES.map(([k, label]) => <Field key={k} id={k} label={label} error={errors[k]}><input {...p(k)} inputMode="numeric" maxLength={k === 'freeDeliveryAbove' ? 5 : 4} /></Field>)}
        </div>
      </section>

      <section className="panel" aria-labelledby="shop-area">
        <div className="set-about">
          <h2 id="shop-area">Delivery area</h2>
          <p>Customers with another PIN code see that you do not deliver there. Leave it empty to deliver everywhere.</p>
        </div>
        <Field id="pins" label="PIN codes you deliver to" error={errors.pins} hint={count ? `${count} PIN code${count === 1 ? '' : 's'}` : 'Put a comma, a space or a new line between them.'}>
          <textarea {...fieldProps('pins', area, errors, (e) => { setArea({ pins: e.target.value }); forget('pins') })} rows={3} inputMode="text" autoComplete="off" placeholder="560001, 560038" />
        </Field>
      </section>

      <div className="set-save">
        {problem && <p className="form-problem" role="alert">{problem}</p>}
        <button type="submit" className="btn btn-scoop" disabled={busy}>Save shop details</button>
      </div>
    </form>
  )
}

export default function AdminShop() {
  const { data, error, reload } = useApi('/shop')
  return <><StaffHead id="shop" />{error ? <LoadError error={error} onRetry={reload} /> : data ? <><div className="set-form mb-4"><CloseShop /></div><ShopForm shop={data} /><div className="set-form mt-4"><OrderAlert /></div></> : <AdminSkeleton tab="list" />}</>
}
