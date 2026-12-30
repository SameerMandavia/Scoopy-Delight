import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaBirthdayCake } from 'react-icons/fa'
import LoadError from '@/shared/ui/LoadError'
import useApi from '@/shared/hooks/useApi'
import { api, errorText } from '@/shared/utils/api'
import { useAuth } from '@/features/auth/AuthContext'
import { useCart } from '@/features/cart/CartContext'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'

// 2024 is a leap year, so 29 February can be shown too
const dateText = (month, day, locale) => new Date(2024, month - 1, day).toLocaleDateString(locale, { day: 'numeric', month: 'long' })

/** Uses the birthday coupon; resolves to true when it is in the cart. */
function useTreat() {
  const { applyCoupon } = useCart()
  const { show } = useToast()
  const { tr } = useT()
  return async (treat) => {
    try { await applyCoupon(treat.code); return true } catch (e) { show({ message: tr(e.message) }); return false }
  }
}

/** Cart: one tap for the birthday coupon. Shows nothing on other days. */
export function BirthdayOffer() {
  const { user } = useAuth()
  const { coupon } = useCart()
  const { t } = useT()
  const treat = useApi(user ? '/me/birthday' : null).data?.treat
  const use = useTreat()
  if (!treat || treat.used || coupon?.code === treat.code) return null
  return (
    <div className="bday-offer mb-3">
      <span><FaBirthdayCake aria-hidden="true" /> {t('bday.happy', 'Happy birthday! {p}% off is waiting for you.', { p: treat.percent })}</span>
      <button type="button" className="btn btn-scoop btn-sm" onClick={() => use(treat)}>{t('bday.useCart', 'Use it')}</button>
    </div>
  )
}

/** Account page: tell us the day and month, and see the coupon in the birthday week. */
export default function Birthday() {
  const { t, tr, locale } = useT()
  const { data, error, reload } = useApi('/me/birthday')
  const { lines } = useCart()
  const navigate = useNavigate()
  const use = useTreat()
  const [form, setForm] = useState(null) // { day, month } while editing
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  const send = async (options) => {
    setBusy(true)
    try { await api('/me/birthday', options); setForm(null); setProblem(''); reload() } catch (e) { setProblem(errorText(e, tr)) } finally { setBusy(false) }
  }
  const save = (e) => {
    e.preventDefault()
    if (!form?.day || !form.month) return setProblem(t('bday.pick', 'Please choose a day and a month.'))
    send({ method: 'PUT', body: { day: Number(form.day), month: Number(form.month) } })
  }
  const set = (e) => { setProblem(''); setForm((f) => ({ day: '', month: '', ...f, [e.target.name]: e.target.value })) }
  const treat = data?.treat
  const editing = data && (form || data.month === null)

  return (
    <section className="mt-5" aria-labelledby="bday-h">
      <h2 id="bday-h" className="section-title mb-3">{t('bday.title', 'Birthday treat')}</h2>
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <div className="skeleton" style={{ height: 110 }} role="status" aria-label={t('bday.loading', 'Loading your birthday treat')} /> : <>
        {treat && (
          <div className="points-now mb-3">
            <strong><FaBirthdayCake aria-hidden="true" /> {treat.used ? t('bday.used', 'You used your treat. See you next year!') : t('bday.happy', 'Happy birthday! {p}% off is waiting for you.', { p: treat.percent })}</strong>
            {!treat.used && <>
              <p>{t('bday.code', 'Your code is {code}. It works once, until {date}.', { code: treat.code, date: new Date(`${treat.until}T12:00`).toLocaleDateString(locale, { dateStyle: 'medium' }) })}</p>
              <button type="button" className="btn btn-scoop" onClick={async () => { if (await use(treat)) navigate(lines.length ? '/cart' : '/menu') }}>{t('bday.use', 'Use it now')}</button>
            </>}
          </div>
        )}
        {editing ? (
          <form onSubmit={save} noValidate>
            <p id="bday-why">{t('bday.why', 'Tell us your birthday and get {p}% off one order that week. We only save the day and month.', { p: data.percent })}</p>
            <div className="d-flex flex-wrap gap-3 align-items-end" role="group" aria-labelledby="bday-h" aria-describedby="bday-why">
              <div><label htmlFor="bday-day" className="form-label fw-semibold">{t('bday.day', 'Day')}</label>
                <select id="bday-day" name="day" className="form-select" value={form?.day ?? ''} onChange={set} aria-invalid={!!problem} aria-describedby={problem ? 'bday-err' : undefined}><option value="">–</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></div>
              <div><label htmlFor="bday-month" className="form-label fw-semibold">{t('bday.month', 'Month')}</label>
                <select id="bday-month" name="month" className="form-select" value={form?.month ?? ''} onChange={set} aria-invalid={!!problem} aria-describedby={problem ? 'bday-err' : undefined}><option value="">–</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2024, i, 1).toLocaleDateString(locale, { month: 'long' })}</option>)}</select></div>
              <button type="submit" className="btn btn-scoop" disabled={busy}>{t('bday.save', 'Save birthday')}</button>
              {data.month !== null && <button type="button" className="btn btn-outline-scoop" onClick={() => { setForm(null); setProblem('') }}>{t('bday.cancel', 'Cancel')}</button>}
            </div>
          </form>
        ) : (
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <span className="me-2">{t('bday.yours', 'Your birthday: {date}', { date: dateText(data.month, data.day, locale) })}</span>
            <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => setForm({ day: String(data.day), month: String(data.month) })}>{t('bday.change', 'Change')}</button>
            <button type="button" className="btn btn-outline-scoop btn-sm" disabled={busy} onClick={() => send({ method: 'DELETE' })}>{t('bday.remove', 'Remove')}</button>
          </div>
        )}
        {problem && <p id="bday-err" className="invalid-msg mt-2 mb-0" role="alert">{problem}</p>}
      </>}
    </section>
  )
}
