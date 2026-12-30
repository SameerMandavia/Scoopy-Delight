import { useState } from 'react'
import Field, { fieldProps } from '@/shared/ui/Field'
import { SHOP, closedNow } from '@/shared/data/config'
import { api } from '@/shared/utils/api'
import { shopTime, tomorrowAt, whenOpen } from '@/shared/utils/slots'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useToast } from '@/shared/context/ToastContext'

/** When the shop opens tomorrow; 11:00 when it is closed that day. */
const nextOpening = () => tomorrowAt((day) => ({ 6: SHOP.hours.saturday, 0: SHOP.hours.sunday })[day] ?? (day % 6 ? SHOP.hours.weekday : null))

function CloseForm({ closed }) {
  const [values, setValues] = useState(() => ({ closedMessage: closed?.message ?? '', closedUntil: closed?.until ? shopTime(closed.until) : nextOpening() }))
  const [timed, setTimed] = useState(!closed || !!closed.until)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const { refresh } = useCatalog()
  const { show } = useToast()
  const change = ({ target: { name, value } }) => { setValues((v) => ({ ...v, [name]: value })); setErrors({}) }

  const run = async (options, done) => {
    setProblem('')
    setBusy(true)
    try {
      await api('/admin/shop/closed', options)
      await refresh()
      show({ message: done })
    } catch (err) { setProblem(err.errors ? Object.values(err.errors).join(' ') : err.message) } finally { setBusy(false) }
  }
  const submit = (e) => {
    e.preventDefault()
    if (timed && !(values.closedUntil > shopTime(Date.now()))) {
      setErrors({ closedUntil: 'Choose a day and a time that are still to come.' })
      return e.currentTarget.elements.closedUntil.focus()
    }
    run({ method: 'PUT', body: { message: values.closedMessage, until: timed ? values.closedUntil : null } }, closed ? 'Saved.' : 'The shop is closed now.')
  }
  return (
    <form onSubmit={submit} noValidate>
      <p role="status" className="shop-state"><span className={`status-pill s-${closed ? 'cancelled' : 'delivered'}`}>{closed ? 'Closed' : 'Follows the opening hours'}</span>{closed && (closed.until ? <> Opens by itself on {whenOpen(closed.until)}.</> : ' Until you open it again.')}</p>
      <Field id="closedMessage" label="Message for customers" hint="Leave it empty to only say that you are closed. The opening time is added by itself.">
        <input {...fieldProps('closedMessage', values, errors, change)} maxLength={120} placeholder="Happy Diwali! We are with our families today." />
      </Field>
      <fieldset className="mb-3">
        <legend className="form-label fw-semibold fs-6">Open again</legend>
        <div className="close-when">
          <label className="check-row"><input type="radio" name="reopen" className="form-check-input" checked={timed} onChange={() => setTimed(true)} />On</label>
          <input {...fieldProps('closedUntil', values, errors, change)} type="datetime-local" aria-label="Day and time" min={shopTime(Date.now())} disabled={!timed} />
        </div>
        {errors.closedUntil && <span id="closedUntil-err" className="invalid-msg" role="alert">{errors.closedUntil}</span>}
        <label className="check-row"><input type="radio" name="reopen" className="form-check-input" checked={!timed} onChange={() => { setTimed(false); setErrors({}) }} />When I open it myself</label>
        <p className="small text-soft mb-0">{timed ? 'Customers can still order for a time after you open.' : 'Nobody can order until you open again.'}</p>
      </fieldset>
      {problem && <p className="form-problem" role="alert">{problem}</p>}
      <div className="d-flex gap-2 flex-wrap">
        {closed && <button type="button" className="btn btn-scoop" disabled={busy} onClick={() => run({ method: 'DELETE' }, 'The shop is open again.')}>Open the shop now</button>}
        <button type="submit" className={`btn ${closed ? 'btn-outline-scoop' : 'btn-scoop'}`} disabled={busy}>{closed ? 'Save changes' : 'Close the shop'}</button>
      </div>
    </form>
  )
}

/** For holidays and busy evenings. Its own form, because it counts at once and the other shop details do not change. */
export default function CloseShop() {
  useCatalog() // draw again when the shop was opened or closed
  const closed = closedNow()
  return (
    <section className="panel" aria-labelledby="shop-close">
      <div className="set-about">
        <h2 id="shop-close">Close the shop</h2>
        <p>For a holiday or an evening with too many orders. Every shop page shows it. Orders you already have stay in the Kitchen.</p>
      </div>
      <div><CloseForm key={closed ? `${closed.until}${closed.message}` : 'open'} closed={closed} /></div>
    </section>
  )
}
